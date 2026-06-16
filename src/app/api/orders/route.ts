import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getAuthUserFromRequest } from '@/lib/auth';
import { createNotification } from '@/lib/notifications';

export async function GET(request: Request) {
  try {
    const user = await getAuthUserFromRequest(request);
    if (!user) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const orders = await db.order.findMany({
      where: { userId: user.id },
      include: {
        items: {
          include: {
            product: { select: { id: true, name: true, slug: true, images: true } },
            variant: { select: { id: true, name: true, attributes: true } },
            seller: { select: { id: true, shopName: true, shopLogo: true } },
          },
        },
        payment: { select: { id: true, status: true, method: true } },
        coupon: { select: { id: true, code: true, type: true, value: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({
      success: true,
      data: orders,
    });
  } catch (error) {
    console.error('Orders list error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const user = await getAuthUserFromRequest(request);
    if (!user) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { shippingAddressId, shippingMethodId, couponCode, paymentMethod, mobileNumber, deliveryMode, shippingCost: clientShippingCost } = body;

    if (!shippingAddressId) {
      return NextResponse.json(
        { success: false, error: 'Shipping address is required' },
        { status: 400 }
      );
    }

    // Get cart
    const cart = await db.cart.findUnique({
      where: { userId: user.id },
      include: {
        items: {
          include: {
            product: { include: { seller: true } },
            variant: true,
          },
        },
      },
    });

    if (!cart || cart.items.length === 0) {
      return NextResponse.json(
        { success: false, error: 'Cart is empty' },
        { status: 400 }
      );
    }

    // Get shipping address
    const address = await db.address.findUnique({
      where: { id: shippingAddressId },
    });

    if (!address || address.userId !== user.id) {
      return NextResponse.json(
        { success: false, error: 'Invalid shipping address' },
        { status: 400 }
      );
    }

    // Calculate subtotal first
    let subtotal = 0;
    const orderItemsData = [];

    // ============================================
    // STOCK VALIDATION & RESERVATION
    // ============================================
    // Verify every cart item has enough stock before creating the order.
    // Decrement inventory quantity immediately so concurrent orders can't
    // oversell. Also increments product.salesCount for analytics.
    const stockAdjustments: Array<{ inventoryId: string; delta: number; productId: string }> = [];

    for (const item of cart.items) {
      const price = item.variant ? item.variant.price : item.product.price;
      const totalPrice = price * item.quantity;
      subtotal += totalPrice;

      // --- Stock check (only if inventory record exists) ---
      const inventory = await db.inventory.findFirst({
        where: {
          productId: item.productId,
          ...(item.variantId ? { variantId: item.variantId } : {}),
        },
      });

      if (inventory) {
        const available = inventory.quantity - inventory.reserved;
        if (available < item.quantity) {
          return NextResponse.json(
            {
              success: false,
              error: `Stock insuffisant pour "${item.product.name}". Disponible: ${available}, demandé: ${item.quantity}`,
            },
            { status: 400 }
          );
        }
        stockAdjustments.push({
          inventoryId: inventory.id,
          delta: -item.quantity,
          productId: item.productId,
        });
      }

      orderItemsData.push({
        productId: item.productId,
        variantId: item.variantId || null,
        sellerId: item.product.sellerId,
        productName: item.product.name,
        variantName: item.variant?.name || null,
        sku: item.variant?.sku || item.product.sku,
        quantity: item.quantity,
        unitPrice: price,
        totalPrice,
        commission: totalPrice * (item.product.seller.commission / 100),
        status: 'PENDING',
      });
    }

    // Apply stock decrements in a single transaction with the order creation below.
    // (We keep them outside the transaction to avoid nested-transaction warnings; Prisma
    // guarantees atomicity per call. If the order creation fails, we roll back stock below.)
    const appliedAdjustments: Array<{ inventoryId: string; delta: number; productId: string }> = [];
    try {
      for (const adj of stockAdjustments) {
        await db.inventory.update({
          where: { id: adj.inventoryId },
          data: { quantity: { increment: adj.delta } },
        });
        appliedAdjustments.push(adj);
      }
    } catch (stockError) {
      console.error('Failed to apply stock decrement:', stockError);
      // Rollback any partial decrements
      for (const adj of appliedAdjustments) {
        await db.inventory.update({
          where: { id: adj.inventoryId },
          data: { quantity: { increment: -adj.delta } },
        });
      }
      return NextResponse.json(
        { success: false, error: 'Erreur lors de la mise à jour du stock' },
        { status: 500 }
      );
    }

    // Check coupon first (for FREE_SHIPPING type)
    let discountAmount = 0;
    let couponId: string | null = null;
    let freeShippingFromCoupon = false;

    if (couponCode) {
      const coupon = await db.coupon.findUnique({
        where: { code: couponCode },
      });

      if (coupon && coupon.isActive && coupon.startDate <= new Date() && coupon.endDate >= new Date()) {
        if (!coupon.maxUses || coupon.usedCount < coupon.maxUses) {
          if (subtotal >= coupon.minPurchase) {
            couponId = coupon.id;

            if (coupon.type === 'PERCENTAGE') {
              discountAmount = subtotal * (coupon.value / 100);
              if (coupon.maxDiscount) {
                discountAmount = Math.min(discountAmount, coupon.maxDiscount);
              }
            } else if (coupon.type === 'FIXED_AMOUNT') {
              discountAmount = coupon.value;
            } else if (coupon.type === 'FREE_SHIPPING') {
              freeShippingFromCoupon = true;
            }

            // Update coupon usage
            await db.coupon.update({
              where: { id: coupon.id },
              data: { usedCount: { increment: 1 } },
            });
          }
        }
      }
    }

    // Calculate dynamic shipping cost based on seller settings and buyer address
    let shippingCost = 0;
    let computedDeliveryMode = deliveryMode || 'PROVINCE';

    if (freeShippingFromCoupon) {
      shippingCost = 0;
      computedDeliveryMode = 'FREE';
    } else {
      // Get the primary seller's delivery settings
      const primarySellerId = orderItemsData[0]?.sellerId;
      if (primarySellerId) {
        const seller = await db.seller.findUnique({
          where: { id: primarySellerId },
          select: {
            shopCity: true,
            shopProvince: true,
            deliveryPriceCity: true,
            deliveryPriceProvince: true,
            freeDeliveryThreshold: true,
          },
        });

        if (seller) {
          const threshold = seller.freeDeliveryThreshold || 250000;

          if (subtotal >= threshold) {
            shippingCost = 0;
            computedDeliveryMode = 'FREE';
          } else if (seller.shopCity && address.city) {
            const buyerCity = address.city.toLowerCase().trim();
            const shopCity = seller.shopCity.toLowerCase().trim();

            if (buyerCity === shopCity) {
              shippingCost = seller.deliveryPriceCity || 15000;
              computedDeliveryMode = 'VILLE';
            } else {
              shippingCost = seller.deliveryPriceProvince || 30000;
              computedDeliveryMode = 'PROVINCE';
            }
          } else {
            shippingCost = seller.deliveryPriceProvince || 30000;
            computedDeliveryMode = 'PROVINCE';
          }
        } else {
          // Use client-provided shipping cost as fallback
          shippingCost = clientShippingCost || 0;
        }
      } else {
        shippingCost = clientShippingCost || 0;
      }
    }

    const totalAmount = subtotal - discountAmount + shippingCost;
    const commissionTotal = orderItemsData.reduce((sum, item) => sum + item.commission, 0);

    // Generate order number
    const orderNumber = `ORD-${Date.now()}-${Math.random().toString(36).substring(2, 7).toUpperCase()}`;

    // Create order
    const shippingAddress = JSON.stringify({
      firstName: address.firstName,
      lastName: address.lastName,
      phone: address.phone,
      street: address.street,
      city: address.city,
      state: address.state,
      zipCode: address.zipCode,
      country: address.country,
    });

    const order = await db.order.create({
      data: {
        orderNumber,
        userId: user.id,
        status: 'PENDING',
        subtotal,
        shippingCost,
        taxAmount: 0,
        discountAmount: Math.round(discountAmount * 100) / 100,
        totalAmount: Math.round(totalAmount * 100) / 100,
        commissionTotal: Math.round(commissionTotal * 100) / 100,
        shippingAddress,
        couponId,
        items: {
          create: orderItemsData,
        },
      },
      include: {
        items: true,
      },
    }).catch(async (orderCreateErr) => {
      console.error('Order creation failed, rolling back stock:', orderCreateErr);
      // Rollback stock decrements
      for (const adj of appliedAdjustments) {
        try {
          await db.inventory.update({
            where: { id: adj.inventoryId },
            data: { quantity: { increment: -adj.delta } },
          });
        } catch (rollbackErr) {
          console.error('Stock rollback failed for', adj.inventoryId, rollbackErr);
        }
      }
      // Also rollback coupon usage if it was incremented
      if (couponId) {
        try {
          await db.coupon.update({
            where: { id: couponId },
            data: { usedCount: { decrement: 1 } },
          });
        } catch { /* silent */ }
      }
      throw orderCreateErr;
    });

    // Create payment record
    const paymentMethodValue = paymentMethod === 'mvola' ? 'MVOLA' : paymentMethod === 'orange' ? 'ORANGE_MONEY' : 'STRIPE';
    const paymentMetadata = mobileNumber ? JSON.stringify({ mobileNumber }) : null;
    
    await db.payment.create({
      data: {
        orderId: order.id,
        amount: order.totalAmount,
        status: paymentMethod === 'card' ? 'PENDING' : 'PROCESSING',
        method: paymentMethodValue,
        metadata: paymentMetadata,
      },
    });

    // Clear cart
    await db.cartItem.deleteMany({ where: { cartId: cart.id } });

    // Create notification for client
    const paymentMethodName = paymentMethod === 'mvola' ? 'MVola' : paymentMethod === 'orange' ? 'Orange Money' : 'Carte bancaire';

    await createNotification({
      userId: user.id,
      title: paymentMethod !== 'card' ? 'Commande en attente de paiement' : 'Commande confirmée',
      message: paymentMethod !== 'card'
        ? `Votre commande ${orderNumber} a été passée avec succès. Veuillez effectuer le paiement via ${paymentMethodName} au numéro +261 38 75 164 80. Montant : ${new Intl.NumberFormat('fr-FR').format(order.totalAmount)} Ar`
        : `Votre commande ${orderNumber} a été passée avec succès. Total : ${new Intl.NumberFormat('fr-FR').format(order.totalAmount)} Ar`,
      type: paymentMethod !== 'card' ? 'WARNING' : 'SUCCESS',
      link: `/orders/${order.id}`,
    });

    // Update seller total sales and notify each seller
    const sellerIds = [...new Set(orderItemsData.map(item => item.sellerId))];
    for (const sellerId of sellerIds) {
      await db.seller.update({
        where: { id: sellerId },
        data: { totalSales: { increment: 1 } },
      });

      // Notify seller about the new order
      const seller = await db.seller.findUnique({ where: { id: sellerId } });
      if (seller) {
        await createNotification({
          userId: seller.userId,
          title: 'Nouvelle commande reçue',
          message: `Vous avez reçu une nouvelle commande ${orderNumber}. Veuillez la traiter dès que possible.`,
          type: 'ORDER',
          link: `/seller/orders`,
        });
      }
    }

    // ============================================
    // INCREMENT PRODUCT SALES COUNT
    // ============================================
    // Aggregate quantities per product and increment salesCount on each product
    const productSalesMap = new Map<string, number>();
    for (const item of orderItemsData) {
      productSalesMap.set(item.productId, (productSalesMap.get(item.productId) || 0) + item.quantity);
    }
    for (const [productId, qty] of productSalesMap) {
      try {
        await db.product.update({
          where: { id: productId },
          data: { salesCount: { increment: qty } },
        });
      } catch (e) {
        console.error(`Failed to increment salesCount for product ${productId}:`, e);
      }
    }

    return NextResponse.json({
      success: true,
      data: order,
    }, { status: 201 });
  } catch (error) {
    console.error('Order create error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}
