"""
Django API views for the Marketplace backend.
Mirrors all Next.js API routes.
"""

import json
import uuid
import time
import math
import re
import bcrypt

from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_http_methods
from django.db.models import Q, Count, Sum, F, IntegerField
from django.db.models.functions import Coalesce

from .models import (
    User, Account, Session, VerificationToken,
    Seller, Category, SubCategory, Brand,
    Product, ProductVariant, Inventory,
    Cart, CartItem, Coupon, Order, OrderItem, Payment,
    Transaction, Review, Address, Wishlist, WishlistItem,
    ProductComparison, Promotion, ShippingMethod, Notification,
    SupportTicket, SupportMessage, ActivityLog, ProductToPromotion,
)


# ============================================================================
# HELPER FUNCTIONS
# ============================================================================

def generate_id():
    """Generate a unique ID similar to Prisma's cuid."""
    return str(uuid.uuid4())


def now_ms():
    """Current timestamp in milliseconds."""
    return int(time.time() * 1000)


def parse_json_body(request):
    """Parse JSON body from request, return (data, error)."""
    try:
        body = request.body
        if not body:
            return None, 'Empty request body'
        return json.loads(body), None
    except json.JSONDecodeError:
        return None, 'Invalid JSON'


def success_response(data, status=200):
    """Return a success JSON response."""
    return JsonResponse({'success': True, 'data': data}, status=status)


def error_response(message, status=400):
    """Return an error JSON response."""
    return JsonResponse({'success': False, 'error': message}, status=status)


def get_auth_user(request):
    """
    Get the authenticated user from the request.
    Checks 3 sources for token:
    1. Authorization: Bearer {token} header
    2. x-auth-token header
    3. auth-token cookie
    Returns user dict or None.
    """
    token = None

    # 1. Try Authorization header (Bearer token)
    auth_header = request.META.get('HTTP_AUTHORIZATION', '')
    if auth_header.startswith('Bearer '):
        token = auth_header[7:]

    # 2. Try custom x-auth-token header
    if not token:
        token = request.META.get('HTTP_X_AUTH_TOKEN', '')

    # 3. Try cookie-based auth
    if not token:
        token = request.COOKIES.get('auth-token', '')

    if not token:
        return None

    try:
        session = Session.objects.select_related('userId').get(sessionToken=token)
        current_time = now_ms()
        if session.expires and session.expires > current_time:
            user = session.userId
            return {
                'id': user.id,
                'email': user.email,
                'name': user.name,
                'role': user.role,
                'image': user.image,
                'isActive': user.isActive,
                'emailVerified': user.emailVerified,
                'createdAt': user.createdAt,
                'updatedAt': user.updatedAt,
            }
    except Session.DoesNotExist:
        pass

    return None


def create_notification(db_user_id, title, message, type='INFO', link=None):
    """Create a notification for a user."""
    try:
        return Notification.objects.create(
            id=generate_id(),
            userId_id=db_user_id,
            title=title,
            message=message,
            type=type,
            link=link,
            createdAt=now_ms(),
        )
    except Exception:
        return None


def notify_admins(title, message, type='INFO', link=None):
    """Notify all admin users."""
    admins = User.objects.filter(role='ADMIN', isActive=True)
    for admin in admins:
        create_notification(admin.id, title, message, type, link)


def user_to_dict(user, include_counts=False):
    """Serialize a User model instance to dict."""
    if not user:
        return None
    data = {
        'id': user.id,
        'email': user.email,
        'name': user.name,
        'image': user.image,
        'role': user.role,
        'isActive': user.isActive,
        'emailVerified': user.emailVerified,
        'createdAt': user.createdAt,
        'updatedAt': user.updatedAt,
    }
    if include_counts:
        data['_count'] = {
            'orders': Order.objects.filter(userId=user.id).count(),
            'reviews': Review.objects.filter(userId=user.id).count(),
        }
    return data


def seller_to_dict(seller, include_user=False, include_product_count=False):
    """Serialize a Seller model instance to dict."""
    if not seller:
        return None
    data = {
        'id': seller.id,
        'shopName': seller.shopName,
        'shopSlug': seller.shopSlug,
        'shopDescription': seller.shopDescription,
        'shopLogo': seller.shopLogo,
        'shopBanner': seller.shopBanner,
        'commission': seller.commission,
        'isApproved': seller.isApproved,
        'isFeatured': seller.isFeatured,
        'rating': seller.rating,
        'totalSales': seller.totalSales,
        'bankInfo': seller.bankInfo,
        'createdAt': seller.createdAt,
        'updatedAt': seller.updatedAt,
        'userId': seller.userId_id,
    }
    if include_user and seller.userId:
        data['user'] = user_to_dict(seller.userId)
    if include_product_count:
        data['_count'] = {
            'products': Product.objects.filter(sellerId=seller.id).count(),
        }
    return data


def category_to_dict(category, include_children=False, include_subcategories=False,
                     include_product_count=False, include_products=False):
    """Serialize a Category model instance to dict."""
    if not category:
        return None
    data = {
        'id': category.id,
        'name': category.name,
        'slug': category.slug,
        'description': category.description,
        'image': category.image,
        'icon': category.icon,
        'isActive': category.isActive,
        'sortOrder': category.sortOrder,
        'parentId': category.parentId_id,
        'createdAt': category.createdAt,
        'updatedAt': category.updatedAt,
    }
    if include_children:
        children = Category.objects.filter(parentId=category.id, isActive=True).order_by('sortOrder')
        data['children'] = [category_to_dict(c) for c in children]
    if include_subcategories:
        subs = SubCategory.objects.filter(categoryId=category.id, isActive=True).order_by('sortOrder')
        data['subCategories'] = [subcategory_to_dict(s) for s in subs]
    if include_product_count:
        data['_count'] = {
            'products': Product.objects.filter(categoryId=category.id, isActive=True).count(),
        }
    if include_products:
        products = Product.objects.filter(categoryId=category.id, isActive=True)[:20]
        data['products'] = [product_to_dict(p, include_seller=True, include_variants=True, include_reviews=True) for p in products]
    return data


def subcategory_to_dict(sub):
    """Serialize a SubCategory model instance to dict."""
    if not sub:
        return None
    return {
        'id': sub.id,
        'name': sub.name,
        'slug': sub.slug,
        'description': sub.description,
        'image': sub.image,
        'isActive': sub.isActive,
        'sortOrder': sub.sortOrder,
        'categoryId': sub.categoryId_id,
        'createdAt': sub.createdAt,
        'updatedAt': sub.updatedAt,
    }


def brand_to_dict(brand):
    """Serialize a Brand model instance to dict."""
    if not brand:
        return None
    return {
        'id': brand.id,
        'name': brand.name,
        'slug': brand.slug,
        'logo': brand.logo,
        'description': brand.description,
        'isActive': brand.isActive,
        'createdAt': brand.createdAt,
        'updatedAt': brand.updatedAt,
    }


def product_to_dict(product, include_seller=False, include_category=False,
                    include_subcategory=False, include_brand=False,
                    include_variants=False, include_inventory=False,
                    include_reviews=False, include_review_ratings_only=False):
    """Serialize a Product model instance to dict."""
    if not product:
        return None

    try:
        images = json.loads(product.images) if product.images else []
    except (json.JSONDecodeError, TypeError):
        images = []

    try:
        tags = json.loads(product.tags) if product.tags else []
    except (json.JSONDecodeError, TypeError):
        tags = []

    data = {
        'id': product.id,
        'name': product.name,
        'slug': product.slug,
        'description': product.description,
        'shortDesc': product.shortDesc,
        'sku': product.sku,
        'price': product.price,
        'comparePrice': product.comparePrice,
        'costPrice': product.costPrice,
        'images': images,
        'isActive': product.isActive,
        'isFeatured': product.isFeatured,
        'isDigital': product.isDigital,
        'weight': product.weight,
        'dimensions': product.dimensions,
        'metaTitle': product.metaTitle,
        'metaDesc': product.metaDesc,
        'tags': tags,
        'rating': product.rating,
        'reviewCount': product.reviewCount,
        'viewCount': product.viewCount,
        'salesCount': product.salesCount,
        'sellerId': product.sellerId_id,
        'categoryId': product.categoryId_id,
        'subCategoryId': product.subCategoryId_id,
        'brandId': product.brandId_id,
        'createdAt': product.createdAt,
        'updatedAt': product.updatedAt,
    }

    if include_seller:
        seller = product.sellerId
        if seller:
            data['seller'] = {
                'id': seller.id,
                'shopName': seller.shopName,
                'shopLogo': seller.shopLogo,
                'rating': seller.rating,
            }

    if include_category:
        cat = product.categoryId
        if cat:
            data['category'] = {
                'id': cat.id,
                'name': cat.name,
                'slug': cat.slug,
            }

    if include_subcategory:
        sub = product.subCategoryId
        if sub:
            data['subCategory'] = {
                'id': sub.id,
                'name': sub.name,
                'slug': sub.slug,
            }

    if include_brand:
        br = product.brandId
        if br:
            data['brand'] = {
                'id': br.id,
                'name': br.name,
                'slug': br.slug,
            }

    if include_variants:
        variants = ProductVariant.objects.filter(productId=product.id, isActive=True)
        data['variants'] = [variant_to_dict(v, include_inventory=include_inventory) for v in variants]

    if include_inventory and not include_variants:
        inventories = Inventory.objects.filter(productId=product.id)
        data['inventory'] = [inventory_to_dict(i) for i in inventories]

    if include_reviews:
        reviews = Review.objects.filter(productId=product.id).select_related('userId').order_by('-createdAt')
        data['reviews'] = [review_to_dict(r, include_user=True) for r in reviews]

    if include_review_ratings_only:
        reviews = Review.objects.filter(productId=product.id).only('rating')
        data['reviews'] = [{'rating': r.rating} for r in reviews]

    return data


def variant_to_dict(variant, include_inventory=False):
    """Serialize a ProductVariant model instance to dict."""
    if not variant:
        return None

    try:
        attributes = json.loads(variant.attributes) if variant.attributes else {}
    except (json.JSONDecodeError, TypeError):
        attributes = {}

    try:
        images = json.loads(variant.images) if variant.images else []
    except (json.JSONDecodeError, TypeError):
        images = []

    data = {
        'id': variant.id,
        'productId': variant.productId_id,
        'sku': variant.sku,
        'name': variant.name,
        'price': variant.price,
        'comparePrice': variant.comparePrice,
        'attributes': attributes,
        'images': images,
        'isActive': variant.isActive,
        'createdAt': variant.createdAt,
        'updatedAt': variant.updatedAt,
    }

    if include_inventory:
        try:
            inv = Inventory.objects.get(variantId=variant.id)
            data['inventory'] = inventory_to_dict(inv)
        except Inventory.DoesNotExist:
            data['inventory'] = None

    return data


def inventory_to_dict(inv):
    """Serialize an Inventory model instance to dict."""
    if not inv:
        return None
    return {
        'id': inv.id,
        'productId': inv.productId_id,
        'variantId': inv.variantId_id,
        'quantity': inv.quantity,
        'reserved': inv.reserved,
        'lowStockThreshold': inv.lowStockThreshold,
        'warehouse': inv.warehouse,
        'updatedAt': inv.updatedAt,
    }


def review_to_dict(review, include_user=False):
    """Serialize a Review model instance to dict."""
    if not review:
        return None

    try:
        images = json.loads(review.images) if review.images else []
    except (json.JSONDecodeError, TypeError):
        images = []

    data = {
        'id': review.id,
        'productId': review.productId_id,
        'userId': review.userId_id,
        'rating': review.rating,
        'title': review.title,
        'comment': review.comment,
        'images': images,
        'isVerified': review.isVerified,
        'helpfulYes': review.helpfulYes,
        'helpfulNo': review.helpfulNo,
        'createdAt': review.createdAt,
        'updatedAt': review.updatedAt,
    }

    if include_user:
        user = review.userId
        if user:
            data['user'] = {
                'id': user.id,
                'name': user.name,
                'image': user.image,
            }

    return data


def address_to_dict(address):
    """Serialize an Address model instance to dict."""
    if not address:
        return None
    return {
        'id': address.id,
        'userId': address.userId_id,
        'label': address.label,
        'firstName': address.firstName,
        'lastName': address.lastName,
        'phone': address.phone,
        'street': address.street,
        'city': address.city,
        'state': address.state,
        'zipCode': address.zipCode,
        'country': address.country,
        'isDefault': address.isDefault,
        'createdAt': address.createdAt,
        'updatedAt': address.updatedAt,
    }


def cart_item_to_dict(item, include_product=False, include_variant=False):
    """Serialize a CartItem model instance to dict."""
    if not item:
        return None
    data = {
        'id': item.id,
        'cartId': item.cartId_id,
        'productId': item.productId_id,
        'variantId': item.variantId_id,
        'quantity': item.quantity,
        'createdAt': item.createdAt,
        'updatedAt': item.updatedAt,
    }
    if include_product:
        product = item.productId
        if product:
            try:
                images = json.loads(product.images) if product.images else []
            except (json.JSONDecodeError, TypeError):
                images = []
            data['product'] = {
                'id': product.id,
                'name': product.name,
                'slug': product.slug,
                'price': product.price,
                'comparePrice': product.comparePrice,
                'images': images,
                'isActive': product.isActive,
            }
            seller = product.sellerId
            if seller:
                data['product']['seller'] = {
                    'id': seller.id,
                    'shopName': seller.shopName,
                }
    if include_variant:
        variant = item.variantId
        if variant:
            try:
                v_images = json.loads(variant.images) if variant.images else []
            except (json.JSONDecodeError, TypeError):
                v_images = []
            try:
                attributes = json.loads(variant.attributes) if variant.attributes else {}
            except (json.JSONDecodeError, TypeError):
                attributes = {}
            data['variant'] = {
                'id': variant.id,
                'name': variant.name,
                'price': variant.price,
                'comparePrice': variant.comparePrice,
                'images': v_images,
                'attributes': attributes,
                'isActive': variant.isActive,
            }
    return data


def cart_to_dict(cart, include_items=False):
    """Serialize a Cart model instance to dict."""
    if not cart:
        return None
    data = {
        'id': cart.id,
        'userId': cart.userId_id,
        'createdAt': cart.createdAt,
        'updatedAt': cart.updatedAt,
    }
    if include_items:
        items = CartItem.objects.filter(cartId=cart.id).select_related(
            'productId', 'productId__sellerId', 'variantId'
        ).order_by('-createdAt')
        data['items'] = [cart_item_to_dict(i, include_product=True, include_variant=True) for i in items]
    return data


def order_item_to_dict(item, include_product=False, include_variant=False, include_seller=False):
    """Serialize an OrderItem model instance to dict."""
    if not item:
        return None
    data = {
        'id': item.id,
        'orderId': item.orderId_id,
        'productId': item.productId_id,
        'variantId': item.variantId_id,
        'sellerId': item.sellerId_id,
        'productName': item.productName,
        'variantName': item.variantName,
        'sku': item.sku,
        'quantity': item.quantity,
        'unitPrice': item.unitPrice,
        'totalPrice': item.totalPrice,
        'commission': item.commission,
        'status': item.status,
        'createdAt': item.createdAt,
    }
    if include_product:
        product = item.productId
        if product:
            try:
                images = json.loads(product.images) if product.images else []
            except (json.JSONDecodeError, TypeError):
                images = []
            data['product'] = {
                'id': product.id,
                'name': product.name,
                'slug': product.slug,
                'images': images,
            }
    if include_variant:
        variant = item.variantId
        if variant:
            try:
                v_images = json.loads(variant.images) if variant.images else []
            except (json.JSONDecodeError, TypeError):
                v_images = []
            try:
                attributes = json.loads(variant.attributes) if variant.attributes else {}
            except (json.JSONDecodeError, TypeError):
                attributes = {}
            data['variant'] = {
                'id': variant.id,
                'name': variant.name,
                'attributes': attributes,
            }
            if include_product:
                data['variant']['images'] = v_images
    if include_seller:
        seller = item.sellerId
        if seller:
            data['seller'] = {
                'id': seller.id,
                'shopName': seller.shopName,
                'shopLogo': seller.shopLogo,
            }
    return data


def payment_to_dict(payment, full=False):
    """Serialize a Payment model instance to dict."""
    if not payment:
        return None
    data = {
        'id': payment.id,
        'orderId': payment.orderId_id,
        'amount': payment.amount,
        'currency': payment.currency,
        'status': payment.status,
        'method': payment.method,
        'createdAt': payment.createdAt,
    }
    if full:
        data.update({
            'stripePaymentId': payment.stripePaymentId,
            'stripeSessionId': payment.stripeSessionId,
            'metadata': payment.metadata,
            'paidAt': payment.paidAt,
            'refundedAt': payment.refundedAt,
            'updatedAt': payment.updatedAt,
        })
    return data


def order_to_dict(order, include_items=False, include_payment=False, include_coupon=False, include_user=False):
    """Serialize an Order model instance to dict."""
    if not order:
        return None
    data = {
        'id': order.id,
        'orderNumber': order.orderNumber,
        'userId': order.userId_id,
        'status': order.status,
        'subtotal': order.subtotal,
        'shippingCost': order.shippingCost,
        'taxAmount': order.taxAmount,
        'discountAmount': order.discountAmount,
        'totalAmount': order.totalAmount,
        'commissionTotal': order.commissionTotal,
        'shippingAddress': order.shippingAddress,
        'billingAddress': order.billingAddress,
        'trackingNumber': order.trackingNumber,
        'notes': order.notes,
        'couponId': order.couponId_id,
        'cancelledAt': order.cancelledAt,
        'deliveredAt': order.deliveredAt,
        'createdAt': order.createdAt,
        'updatedAt': order.updatedAt,
    }
    if include_items:
        items = OrderItem.objects.filter(orderId=order.id).select_related(
            'productId', 'variantId', 'sellerId'
        )
        data['items'] = [order_item_to_dict(i, include_product=True, include_variant=True, include_seller=True) for i in items]
    if include_payment:
        try:
            payment = Payment.objects.get(orderId=order.id)
            data['payment'] = payment_to_dict(payment, full=True)
        except Payment.DoesNotExist:
            data['payment'] = None
    if include_coupon:
        coupon = order.couponId
        if coupon:
            data['coupon'] = {
                'id': coupon.id,
                'code': coupon.code,
                'type': coupon.type,
                'value': coupon.value,
            }
        else:
            data['coupon'] = None
    if include_user:
        user = order.userId
        if user:
            data['user'] = {
                'id': user.id,
                'name': user.name,
                'email': user.email,
            }
    return data


def wishlist_item_to_dict(item, include_product=False):
    """Serialize a WishlistItem model instance to dict."""
    if not item:
        return None
    data = {
        'id': item.id,
        'wishlistId': item.wishlistId_id,
        'productId': item.productId_id,
        'createdAt': item.createdAt,
    }
    if include_product:
        product = item.productId
        if product:
            try:
                images = json.loads(product.images) if product.images else []
            except (json.JSONDecodeError, TypeError):
                images = []
            p_data = {
                'id': product.id,
                'name': product.name,
                'slug': product.slug,
                'price': product.price,
                'comparePrice': product.comparePrice,
                'images': images,
                'isActive': product.isActive,
            }
            seller = product.sellerId
            if seller:
                p_data['seller'] = {'id': seller.id, 'shopName': seller.shopName}
            cat = product.categoryId
            if cat:
                p_data['category'] = {'id': cat.id, 'name': cat.name, 'slug': cat.slug}
            variants = ProductVariant.objects.filter(productId=product.id, isActive=True)
            p_data['variants'] = [variant_to_dict(v) for v in variants]
            reviews = Review.objects.filter(productId=product.id).only('rating')
            p_data['reviews'] = [{'rating': r.rating} for r in reviews]
            data['product'] = p_data
    return data


def wishlist_to_dict(wishlist, include_items=False):
    """Serialize a Wishlist model instance to dict."""
    if not wishlist:
        return None
    data = {
        'id': wishlist.id,
        'userId': wishlist.userId_id,
        'createdAt': wishlist.createdAt,
        'updatedAt': wishlist.updatedAt,
    }
    if include_items:
        items = WishlistItem.objects.filter(wishlistId=wishlist.id).select_related(
            'productId', 'productId__sellerId', 'productId__categoryId'
        ).order_by('-createdAt')
        data['items'] = [wishlist_item_to_dict(i, include_product=True) for i in items]
    return data


def notification_to_dict(notification):
    """Serialize a Notification model instance to dict."""
    if not notification:
        return None
    return {
        'id': notification.id,
        'userId': notification.userId_id,
        'title': notification.title,
        'message': notification.message,
        'type': notification.type,
        'isRead': notification.isRead,
        'link': notification.link,
        'createdAt': notification.createdAt,
    }


def promotion_to_dict(promotion, include_seller=False, include_category=False, include_products=False):
    """Serialize a Promotion model instance to dict."""
    if not promotion:
        return None
    data = {
        'id': promotion.id,
        'name': promotion.name,
        'description': promotion.description,
        'type': promotion.type,
        'value': promotion.value,
        'minPurchase': promotion.minPurchase,
        'maxDiscount': promotion.maxDiscount,
        'startDate': promotion.startDate,
        'endDate': promotion.endDate,
        'isActive': promotion.isActive,
        'scope': promotion.scope,
        'sellerId': promotion.sellerId_id,
        'categoryId': promotion.categoryId_id,
        'createdAt': promotion.createdAt,
        'updatedAt': promotion.updatedAt,
    }
    if include_seller:
        seller = promotion.sellerId
        if seller:
            data['seller'] = {
                'id': seller.id,
                'shopName': seller.shopName,
                'shopSlug': seller.shopSlug,
            }
    if include_category:
        cat = promotion.categoryId
        if cat:
            data['category'] = {
                'id': cat.id,
                'name': cat.name,
                'slug': cat.slug,
            }
    if include_products:
        ptp_entries = ProductToPromotion.objects.filter(A=promotion.id).select_related('B')
        data['products'] = [{'id': p.B.id, 'name': p.B.name, 'slug': p.B.slug, 'price': p.B.price} for p in ptp_entries if p.B]
    return data


def shipping_method_to_dict(method):
    """Serialize a ShippingMethod model instance to dict."""
    if not method:
        return None
    return {
        'id': method.id,
        'name': method.name,
        'description': method.description,
        'price': method.price,
        'estimatedDays': method.estimatedDays,
        'isActive': method.isActive,
        'createdAt': method.createdAt,
        'updatedAt': method.updatedAt,
    }


def slugify(text):
    """Generate a slug from text."""
    slug = text.lower()
    slug = re.sub(r'[^a-z0-9]+', '-', slug)
    slug = re.sub(r'^-|-$', '', slug)
    return slug


# ============================================================================
# HEALTH
# ============================================================================

@csrf_exempt
def health_check(request):
    """Health check endpoint."""
    return success_response({
        'name': 'Marketplace API',
        'version': '1.0.0',
        'status': 'healthy',
        'timestamp': now_ms(),
    })


# ============================================================================
# AUTH
# ============================================================================

@csrf_exempt
def auth_login(request):
    """POST /api/auth/login - Login with email/password."""
    if request.method != 'POST':
        return error_response('Method not allowed', 405)

    data, err = parse_json_body(request)
    if err:
        return error_response(err, 400)

    email = data.get('email', '')
    password = data.get('password', '')

    if not email or not password:
        return error_response('Email and password are required', 400)

    try:
        user = User.objects.get(email=email)
    except User.DoesNotExist:
        return error_response('Invalid email or password', 401)

    if not user.password:
        return error_response('Invalid email or password', 401)

    if not bcrypt.checkpw(password.encode(), user.password.encode()):
        return error_response('Invalid email or password', 401)

    if not user.isActive:
        return error_response('Account is deactivated', 403)

    # Clean up old sessions
    Session.objects.filter(userId=user.id).delete()

    # Create new session
    session_token = str(uuid.uuid4())
    expires = now_ms() + 7 * 24 * 60 * 60 * 1000  # 7 days in ms

    Session.objects.create(
        id=generate_id(),
        sessionToken=session_token,
        userId=user,
        expires=expires,
    )

    response = success_response({
        'user': {
            'id': user.id,
            'email': user.email,
            'name': user.name,
            'role': user.role,
            'image': user.image,
            'isActive': user.isActive,
        },
        'token': session_token,
    })

    # Set cookie
    response.set_cookie(
        'auth-token',
        session_token,
        httponly=True,
        max_age=7 * 24 * 60 * 60,
        path='/',
        samesite='Lax',
    )

    return response


@csrf_exempt
def auth_register(request):
    """POST /api/auth/register - Register new user."""
    if request.method != 'POST':
        return error_response('Method not allowed', 405)

    data, err = parse_json_body(request)
    if err:
        return error_response(err, 400)

    email = data.get('email', '')
    name = data.get('name', '')
    password = data.get('password', '')
    role = data.get('role', 'CLIENT')

    if not email or not name or not password:
        return error_response('Email, name, and password are required', 400)

    if len(password) < 6:
        return error_response('Password must be at least 6 characters', 400)

    if User.objects.filter(email=email).exists():
        return error_response('Email already registered', 400)

    hashed_password = bcrypt.hashpw(password.encode(), bcrypt.gensalt(10)).decode()
    user_role = 'SELLER' if role == 'SELLER' else 'CLIENT'
    current_time = now_ms()

    user = User.objects.create(
        id=generate_id(),
        email=email,
        name=name,
        password=hashed_password,
        role=user_role,
        createdAt=current_time,
        updatedAt=current_time,
    )

    # Create session
    session_token = str(uuid.uuid4())
    expires = now_ms() + 7 * 24 * 60 * 60 * 1000

    Session.objects.create(
        id=generate_id(),
        sessionToken=session_token,
        userId=user,
        expires=expires,
    )

    # Create wishlist and cart for new user
    try:
        Wishlist.objects.create(id=generate_id(), userId=user, createdAt=current_time, updatedAt=current_time)
    except Exception:
        pass
    try:
        Cart.objects.create(id=generate_id(), userId=user, createdAt=current_time, updatedAt=current_time)
    except Exception:
        pass

    response = success_response({
        'user': {
            'id': user.id,
            'email': user.email,
            'name': user.name,
            'role': user.role,
            'image': user.image,
            'isActive': user.isActive,
        },
        'token': session_token,
    })

    response.set_cookie(
        'auth-token',
        session_token,
        httponly=True,
        max_age=7 * 24 * 60 * 60,
        path='/',
        samesite='Lax',
    )

    return response


@csrf_exempt
def auth_me(request):
    """GET /api/auth/me - Get current authenticated user."""
    if request.method != 'GET':
        return error_response('Method not allowed', 405)

    user = get_auth_user(request)
    if not user:
        return error_response('Not authenticated', 401)

    return success_response({
        'id': user['id'],
        'email': user['email'],
        'name': user['name'],
        'role': user['role'],
        'image': user['image'],
        'isActive': user['isActive'],
    })


@csrf_exempt
def auth_logout(request):
    """POST /api/auth/logout - Logout user."""
    if request.method != 'POST':
        return error_response('Method not allowed', 405)

    user = get_auth_user(request)
    if user:
        Session.objects.filter(userId=user['id']).delete()

    response = success_response({'message': 'Logged out successfully'})
    response.delete_cookie('auth-token', path='/')

    return response


# ============================================================================
# PRODUCTS
# ============================================================================

@csrf_exempt
def products_list(request):
    """GET /api/products - List products with filters."""
    if request.method != 'GET':
        return error_response('Method not allowed', 405)

    category_slug = request.GET.get('category', '')
    search = request.GET.get('search', '')
    min_price = request.GET.get('minPrice', '')
    max_price = request.GET.get('maxPrice', '')
    sort = request.GET.get('sort', 'createdAt')
    order = request.GET.get('order', 'desc')
    page = int(request.GET.get('page', '1'))
    limit = int(request.GET.get('limit', '12'))

    qs = Product.objects.filter(isActive=True).select_related(
        'sellerId', 'categoryId', 'subCategoryId', 'brandId'
    )

    if category_slug:
        qs = qs.filter(categoryId__slug=category_slug)

    if search:
        qs = qs.filter(
            Q(name__icontains=search) |
            Q(description__icontains=search) |
            Q(tags__icontains=search)
        )

    if min_price:
        try:
            qs = qs.filter(price__gte=float(min_price))
        except ValueError:
            pass

    if max_price:
        try:
            qs = qs.filter(price__lte=float(max_price))
        except ValueError:
            pass

    # Ordering
    valid_sorts = {'price', 'name', 'createdAt', 'salesCount', 'rating'}
    if sort not in valid_sorts:
        sort = 'createdAt'
    order_prefix = '' if order == 'asc' else '-'
    qs = qs.order_by(f'{order_prefix}{sort}')

    total = qs.count()
    total_pages = math.ceil(total / limit) if limit > 0 else 1
    offset = (page - 1) * limit
    products = qs[offset:offset + limit]

    products_data = []
    for p in products:
        pd = product_to_dict(p, include_seller=True, include_category=True,
                             include_subcategory=True, include_brand=True,
                             include_review_ratings_only=True)
        # Add variants
        variants = ProductVariant.objects.filter(productId=p.id, isActive=True)
        pd['variants'] = [variant_to_dict(v) for v in variants]
        products_data.append(pd)

    return success_response({
        'products': products_data,
        'pagination': {
            'page': page,
            'limit': limit,
            'total': total,
            'totalPages': total_pages,
        },
    })


@csrf_exempt
def products_featured(request):
    """GET /api/products/featured - Get featured products."""
    if request.method != 'GET':
        return error_response('Method not allowed', 405)

    products = Product.objects.filter(
        isActive=True, isFeatured=True
    ).select_related('sellerId', 'categoryId').order_by('-salesCount')[:12]

    data = []
    for p in products:
        pd = product_to_dict(p, include_seller=True, include_category=True,
                             include_review_ratings_only=True)
        variants = ProductVariant.objects.filter(productId=p.id, isActive=True)
        pd['variants'] = [variant_to_dict(v) for v in variants]
        data.append(pd)

    return success_response(data)


@csrf_exempt
def products_search(request):
    """GET /api/products/search - Search products."""
    if request.method != 'GET':
        return error_response('Method not allowed', 405)

    q = request.GET.get('q', '')
    limit = int(request.GET.get('limit', '20'))

    if not q:
        return error_response('Search query is required', 400)

    products = Product.objects.filter(
        isActive=True
    ).filter(
        Q(name__icontains=q) |
        Q(description__icontains=q) |
        Q(tags__icontains=q) |
        Q(sku__icontains=q)
    ).select_related('sellerId', 'categoryId')[:limit]

    data = []
    for p in products:
        pd = product_to_dict(p, include_seller=True, include_category=True,
                             include_review_ratings_only=True)
        variants = ProductVariant.objects.filter(productId=p.id, isActive=True)
        pd['variants'] = [variant_to_dict(v) for v in variants]
        data.append(pd)

    return success_response(data)


@csrf_exempt
def product_detail(request, product_id):
    """GET /api/products/{id} - Get single product detail."""
    if request.method != 'GET':
        return error_response('Method not allowed', 405)

    try:
        product = Product.objects.select_related(
            'sellerId', 'categoryId', 'subCategoryId', 'brandId'
        ).get(id=product_id)
    except Product.DoesNotExist:
        return error_response('Product not found', 404)

    # Increment view count
    Product.objects.filter(id=product_id).update(viewCount=F('viewCount') + 1)

    # Seller details
    seller = product.sellerId
    seller_data = None
    if seller:
        seller_data = {
            'id': seller.id,
            'shopName': seller.shopName,
            'shopLogo': seller.shopLogo,
            'shopDescription': seller.shopDescription,
            'rating': seller.rating,
            'totalSales': seller.totalSales,
            'isApproved': seller.isApproved,
        }

    # Variants with inventory
    variants = ProductVariant.objects.filter(productId=product.id, isActive=True)
    variants_data = []
    for v in variants:
        vd = variant_to_dict(v, include_inventory=True)
        variants_data.append(vd)

    # Inventory
    inventories = Inventory.objects.filter(productId=product.id)
    inventory_data = [inventory_to_dict(i) for i in inventories]

    # Reviews with user info
    reviews = Review.objects.filter(productId=product.id).select_related('userId').order_by('-createdAt')
    reviews_data = [review_to_dict(r, include_user=True) for r in reviews]

    try:
        images = json.loads(product.images) if product.images else []
    except (json.JSONDecodeError, TypeError):
        images = []
    try:
        tags = json.loads(product.tags) if product.tags else []
    except (json.JSONDecodeError, TypeError):
        tags = []

    data = {
        'id': product.id,
        'name': product.name,
        'slug': product.slug,
        'description': product.description,
        'shortDesc': product.shortDesc,
        'sku': product.sku,
        'price': product.price,
        'comparePrice': product.comparePrice,
        'costPrice': product.costPrice,
        'images': images,
        'isActive': product.isActive,
        'isFeatured': product.isFeatured,
        'isDigital': product.isDigital,
        'weight': product.weight,
        'dimensions': product.dimensions,
        'metaTitle': product.metaTitle,
        'metaDesc': product.metaDesc,
        'tags': tags,
        'rating': product.rating,
        'reviewCount': product.reviewCount,
        'viewCount': product.viewCount + 1,  # Reflect the increment
        'salesCount': product.salesCount,
        'sellerId': product.sellerId_id,
        'categoryId': product.categoryId_id,
        'subCategoryId': product.subCategoryId_id,
        'brandId': product.brandId_id,
        'createdAt': product.createdAt,
        'updatedAt': product.updatedAt,
        'seller': seller_data,
        'category': {'id': product.categoryId.id, 'name': product.categoryId.name, 'slug': product.categoryId.slug} if product.categoryId else None,
        'subCategory': {'id': product.subCategoryId.id, 'name': product.subCategoryId.name, 'slug': product.subCategoryId.slug} if product.subCategoryId else None,
        'brand': {'id': product.brandId.id, 'name': product.brandId.name, 'slug': product.brandId.slug} if product.brandId else None,
        'variants': variants_data,
        'inventory': inventory_data,
        'reviews': reviews_data,
    }

    return success_response(data)


# ============================================================================
# CATEGORIES
# ============================================================================

@csrf_exempt
def categories_list(request):
    """GET /api/categories - List active parent categories."""
    if request.method != 'GET':
        return error_response('Method not allowed', 405)

    categories = Category.objects.filter(isActive=True, parentId=None).order_by('sortOrder')

    data = []
    for cat in categories:
        cd = category_to_dict(cat, include_children=True, include_subcategories=True, include_product_count=True)
        data.append(cd)

    return success_response(data)


@csrf_exempt
def category_detail(request, cat_id):
    """GET /api/categories/{id_or_slug} - Get category detail by ID or slug."""
    if request.method != 'GET':
        return error_response('Method not allowed', 405)

    # Try by ID first, then by slug
    category = None
    try:
        category = Category.objects.get(id=cat_id)
    except Category.DoesNotExist:
        try:
            category = Category.objects.get(slug=cat_id, isActive=True)
        except Category.DoesNotExist:
            pass

    if not category:
        return error_response('Category not found', 404)

    data = category_to_dict(
        category,
        include_children=True,
        include_subcategories=True,
        include_products=True,
        include_product_count=True,
    )

    return success_response(data)


# ============================================================================
# CART
# ============================================================================

@csrf_exempt
def cart_get(request):
    """GET /api/cart - Get user's cart."""
    if request.method != 'GET':
        return error_response('Method not allowed', 405)

    user = get_auth_user(request)
    if not user:
        return error_response('Unauthorized', 401)

    try:
        cart = Cart.objects.get(userId=user['id'])
        return success_response(cart_to_dict(cart, include_items=True))
    except Cart.DoesNotExist:
        return success_response({'id': None, 'items': []})


@csrf_exempt
def cart_add(request):
    """POST /api/cart/add - Add item to cart."""
    if request.method != 'POST':
        return error_response('Method not allowed', 405)

    user = get_auth_user(request)
    if not user:
        return error_response('Unauthorized', 401)

    data, err = parse_json_body(request)
    if err:
        return error_response(err, 400)

    product_id = data.get('productId', '')
    variant_id = data.get('variantId') or None
    quantity = data.get('quantity', 1)

    if not product_id:
        return error_response('Product ID is required', 400)

    # Verify product exists and is active
    try:
        product = Product.objects.get(id=product_id)
        if not product.isActive:
            return error_response('Product not found or inactive', 404)
    except Product.DoesNotExist:
        return error_response('Product not found or inactive', 404)

    # Get or create cart
    cart, _ = Cart.objects.get_or_create(
        userId_id=user['id'],
        defaults={'id': generate_id(), 'createdAt': now_ms(), 'updatedAt': now_ms()}
    )

    # Check if item already in cart
    existing_filter = {'cartId': cart, 'productId_id': product_id}
    if variant_id:
        existing_filter['variantId_id'] = variant_id
    else:
        existing_filter['variantId__isnull'] = True

    try:
        existing_item = CartItem.objects.get(**existing_filter)
        existing_item.quantity += quantity
        existing_item.updatedAt = now_ms()
        existing_item.save()
    except CartItem.DoesNotExist:
        CartItem.objects.create(
            id=generate_id(),
            cartId=cart,
            productId_id=product_id,
            variantId_id=variant_id,
            quantity=quantity,
            createdAt=now_ms(),
            updatedAt=now_ms(),
        )

    cart.updatedAt = now_ms()
    cart.save()

    return success_response(cart_to_dict(cart, include_items=True))


@csrf_exempt
def cart_update(request):
    """PUT /api/cart/update - Update cart item quantity."""
    if request.method != 'PUT':
        return error_response('Method not allowed', 405)

    user = get_auth_user(request)
    if not user:
        return error_response('Unauthorized', 401)

    data, err = parse_json_body(request)
    if err:
        return error_response(err, 400)

    cart_item_id = data.get('cartItemId', '')
    quantity = data.get('quantity')

    if not cart_item_id or quantity is None:
        return error_response('Cart item ID and quantity are required', 400)

    if quantity < 1:
        # Remove item
        try:
            item = CartItem.objects.select_related('cartId').get(id=cart_item_id)
            if item.cartId.userId_id != user['id']:
                return error_response('Cart item not found', 404)
            item.delete()
            return success_response({'message': 'Item removed from cart'})
        except CartItem.DoesNotExist:
            return error_response('Cart item not found', 404)

    # Verify cart item belongs to user
    try:
        item = CartItem.objects.select_related('cartId').get(id=cart_item_id)
        if item.cartId.userId_id != user['id']:
            return error_response('Cart item not found', 404)
        item.quantity = quantity
        item.updatedAt = now_ms()
        item.save()

        cart = item.cartId
        return success_response(cart_to_dict(cart, include_items=True))
    except CartItem.DoesNotExist:
        return error_response('Cart item not found', 404)


@csrf_exempt
def cart_remove(request):
    """DELETE /api/cart/remove - Remove cart item."""
    if request.method != 'DELETE':
        return error_response('Method not allowed', 405)

    user = get_auth_user(request)
    if not user:
        return error_response('Unauthorized', 401)

    # Try body first, then query params
    cart_item_id = None
    try:
        data, _ = parse_json_body(request)
        if data:
            cart_item_id = data.get('cartItemId')
    except Exception:
        pass

    if not cart_item_id:
        cart_item_id = request.GET.get('cartItemId', '')

    if not cart_item_id:
        return error_response('Cart item ID is required', 400)

    try:
        item = CartItem.objects.select_related('cartId').get(id=cart_item_id)
        if item.cartId.userId_id != user['id']:
            return error_response('Cart item not found', 404)
        item.delete()
        return success_response({'message': 'Item removed from cart'})
    except CartItem.DoesNotExist:
        return error_response('Cart item not found', 404)


# ============================================================================
# ORDERS
# ============================================================================

@csrf_exempt
def orders_list(request):
    """GET /api/orders - List user's orders. POST /api/orders - Create order."""
    if request.method == 'GET':
        return _orders_list_get(request)
    elif request.method == 'POST':
        return _orders_create_post(request)
    else:
        return error_response('Method not allowed', 405)


def _orders_list_get(request):
    """List user's orders."""
    user = get_auth_user(request)
    if not user:
        return error_response('Unauthorized', 401)

    orders = Order.objects.filter(userId=user['id']).order_by('-createdAt')

    data = []
    for order in orders:
        od = order_to_dict(order, include_items=True, include_payment=True, include_coupon=True)
        data.append(od)

    return success_response(data)


def _orders_create_post(request):
    """Create order from cart."""
    user = get_auth_user(request)
    if not user:
        return error_response('Unauthorized', 401)

    data, err = parse_json_body(request)
    if err:
        return error_response(err, 400)

    shipping_address_id = data.get('shippingAddressId', '')
    shipping_method_id = data.get('shippingMethodId')
    coupon_code = data.get('couponCode')
    payment_method = data.get('paymentMethod', 'card')
    mobile_number = data.get('mobileNumber')

    if not shipping_address_id:
        return error_response('Shipping address is required', 400)

    # Get cart
    try:
        cart = Cart.objects.get(userId=user['id'])
    except Cart.DoesNotExist:
        return error_response('Cart is empty', 400)

    cart_items = CartItem.objects.filter(cartId=cart.id).select_related('productId', 'productId__sellerId', 'variantId')
    if not cart_items.exists():
        return error_response('Cart is empty', 400)

    # Get shipping address
    try:
        address = Address.objects.get(id=shipping_address_id)
        if address.userId_id != user['id']:
            return error_response('Invalid shipping address', 400)
    except Address.DoesNotExist:
        return error_response('Invalid shipping address', 400)

    # Get shipping cost
    shipping_cost = 0
    if shipping_method_id:
        try:
            shipping_method = ShippingMethod.objects.get(id=shipping_method_id)
            shipping_cost = shipping_method.price
        except ShippingMethod.DoesNotExist:
            pass

    # Calculate subtotal and order items
    subtotal = 0
    order_items_data = []

    for item in cart_items:
        if item.variantId:
            price = item.variantId.price
        else:
            price = item.productId.price
        total_price = price * item.quantity
        subtotal += total_price

        seller = item.productId.sellerId
        commission_rate = seller.commission if seller else 10.0

        order_items_data.append({
            'productId_id': item.productId_id,
            'variantId_id': item.variantId_id,
            'sellerId_id': item.productId.sellerId_id,
            'productName': item.productId.name,
            'variantName': item.variantId.name if item.variantId else None,
            'sku': item.variantId.sku if item.variantId else item.productId.sku,
            'quantity': item.quantity,
            'unitPrice': price,
            'totalPrice': total_price,
            'commission': total_price * (commission_rate / 100),
            'status': 'PENDING',
        })

    # Check coupon
    discount_amount = 0
    coupon_id = None
    current_time_ms = now_ms()

    if coupon_code:
        try:
            coupon = Coupon.objects.get(code=coupon_code)
            if (coupon.isActive and
                coupon.startDate <= current_time_ms and
                coupon.endDate >= current_time_ms and
                (not coupon.maxUses or coupon.usedCount < coupon.maxUses) and
                subtotal >= coupon.minPurchase):

                coupon_id = coupon.id
                if coupon.type == 'PERCENTAGE':
                    discount_amount = subtotal * (coupon.value / 100)
                    if coupon.maxDiscount:
                        discount_amount = min(discount_amount, coupon.maxDiscount)
                elif coupon.type == 'FIXED_AMOUNT':
                    discount_amount = coupon.value

                # Update coupon usage
                Coupon.objects.filter(id=coupon.id).update(usedCount=F('usedCount') + 1)
        except Coupon.DoesNotExist:
            pass

    tax_rate = 0.2  # 20%
    tax_amount = round((subtotal - discount_amount) * tax_rate, 2)
    total_amount = round(subtotal - discount_amount + shipping_cost + tax_amount, 2)
    commission_total = round(sum(oi['commission'] for oi in order_items_data), 2)

    # Generate order number
    order_number = f"ORD-{current_time_ms}-{uuid.uuid4().hex[:5].upper()}"

    # Shipping address JSON
    shipping_address = json.dumps({
        'firstName': address.firstName,
        'lastName': address.lastName,
        'phone': address.phone,
        'street': address.street,
        'city': address.city,
        'state': address.state,
        'zipCode': address.zipCode,
        'country': address.country,
    })

    # Create order
    order = Order.objects.create(
        id=generate_id(),
        orderNumber=order_number,
        userId_id=user['id'],
        status='PENDING',
        subtotal=subtotal,
        shippingCost=shipping_cost,
        taxAmount=tax_amount,
        discountAmount=round(discount_amount, 2),
        totalAmount=total_amount,
        commissionTotal=commission_total,
        shippingAddress=shipping_address,
        couponId_id=coupon_id,
        createdAt=current_time_ms,
        updatedAt=current_time_ms,
    )

    # Create order items
    for oi in order_items_data:
        OrderItem.objects.create(
            id=generate_id(),
            orderId=order,
            productId_id=oi['productId_id'],
            variantId_id=oi['variantId_id'],
            sellerId_id=oi['sellerId_id'],
            productName=oi['productName'],
            variantName=oi['variantName'],
            sku=oi['sku'],
            quantity=oi['quantity'],
            unitPrice=oi['unitPrice'],
            totalPrice=oi['totalPrice'],
            commission=oi['commission'],
            status=oi['status'],
            createdAt=current_time_ms,
        )

    # Create payment
    payment_method_map = {'mvola': 'MVOLA', 'orange': 'ORANGE_MONEY', 'card': 'STRIPE'}
    payment_method_value = payment_method_map.get(payment_method, 'STRIPE')
    payment_metadata = json.dumps({'mobileNumber': mobile_number}) if mobile_number else None
    payment_status = 'PENDING' if payment_method == 'card' else 'PROCESSING'

    Payment.objects.create(
        id=generate_id(),
        orderId=order,
        amount=order.totalAmount,
        status=payment_status,
        method=payment_method_value,
        metadata=payment_metadata,
        createdAt=current_time_ms,
        updatedAt=current_time_ms,
    )

    # Clear cart
    CartItem.objects.filter(cartId=cart.id).delete()

    # Create notification for client
    payment_method_name = {'mvola': 'MVola', 'orange': 'Orange Money', 'card': 'Carte bancaire'}
    pm_name = payment_method_name.get(payment_method, 'Carte bancaire')

    if payment_method != 'card':
        notif_title = 'Commande en attente de paiement'
        notif_message = f'Votre commande {order_number} a été passée avec succès. Veuillez effectuer le paiement via {pm_name} au numéro +261 38 75 164 80. Montant : {total_amount:,.0f} Ar'
        notif_type = 'WARNING'
    else:
        notif_title = 'Commande confirmée'
        notif_message = f'Votre commande {order_number} a été passée avec succès. Total : {total_amount:,.0f} Ar'
        notif_type = 'SUCCESS'

    create_notification(user['id'], notif_title, notif_message, notif_type, f'/orders/{order.id}')

    # Update seller total sales and notify each seller
    seller_ids = list(set(oi['sellerId_id'] for oi in order_items_data))
    for sid in seller_ids:
        Seller.objects.filter(id=sid).update(totalSales=F('totalSales') + 1)
        try:
            seller = Seller.objects.get(id=sid)
            create_notification(
                seller.userId_id,
                'Nouvelle commande reçue',
                f'Vous avez reçu une nouvelle commande {order_number}. Veuillez la traiter dès que possible.',
                'ORDER',
                '/seller/orders',
            )
        except Seller.DoesNotExist:
            pass

    return success_response(order_to_dict(order, include_items=True), status=201)


@csrf_exempt
def order_detail(request, order_id):
    """GET /api/orders/{id} - Get order detail."""
    if request.method != 'GET':
        return error_response('Method not allowed', 405)

    user = get_auth_user(request)
    if not user:
        return error_response('Unauthorized', 401)

    try:
        order = Order.objects.get(id=order_id)
    except Order.DoesNotExist:
        return error_response('Order not found', 404)

    if order.userId_id != user['id'] and user['role'] != 'ADMIN':
        return error_response('Forbidden', 403)

    return success_response(order_to_dict(order, include_items=True, include_payment=True, include_coupon=True))


@csrf_exempt
def order_update_status(request, order_id):
    """PUT /api/orders/{id}/status - Update order status."""
    if request.method != 'PUT':
        return error_response('Method not allowed', 405)

    user = get_auth_user(request)
    if not user:
        return error_response('Unauthorized', 401)

    if user['role'] not in ('ADMIN', 'SELLER'):
        return error_response('Forbidden', 403)

    data, err = parse_json_body(request)
    if err:
        return error_response(err, 400)

    status = data.get('status', '')
    valid_statuses = ['PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED', 'REFUNDED']
    if status not in valid_statuses:
        return error_response('Invalid status', 400)

    try:
        order = Order.objects.get(id=order_id)
    except Order.DoesNotExist:
        return error_response('Order not found', 404)

    update_data = {'status': status, 'updatedAt': now_ms()}
    if status == 'DELIVERED':
        update_data['deliveredAt'] = now_ms()
    if status == 'CANCELLED':
        update_data['cancelledAt'] = now_ms()

    Order.objects.filter(id=order_id).update(**update_data)

    # Create notification for user
    status_messages = {
        'PENDING': 'Votre commande est en attente de traitement.',
        'CONFIRMED': 'Votre commande a été confirmée par le vendeur.',
        'PROCESSING': 'Votre commande est en cours de préparation.',
        'SHIPPED': 'Votre commande a été expédiée ! Vous la recevrez bientôt.',
        'DELIVERED': 'Votre commande a été livrée avec succès !',
        'CANCELLED': 'Votre commande a été annulée.',
        'REFUNDED': 'Un remboursement a été effectué pour votre commande.',
    }

    notif_type = 'ORDER'
    if status == 'DELIVERED':
        notif_type = 'SUCCESS'
    elif status == 'CANCELLED':
        notif_type = 'WARNING'

    create_notification(
        order.userId_id,
        f'Commande {order.orderNumber} - {status}',
        status_messages.get(status, f'Le statut de votre commande {order.orderNumber} a été mis à jour : {status}.'),
        notif_type,
        f'/orders/{order.id}',
    )

    # Update payment status on delivery/cancellation
    if status == 'DELIVERED':
        Payment.objects.filter(orderId=order.id).update(status='COMPLETED', paidAt=now_ms(), updatedAt=now_ms())
    if status == 'CANCELLED':
        Payment.objects.filter(orderId=order.id).update(status='REFUNDED', refundedAt=now_ms(), updatedAt=now_ms())

    order.refresh_from_db()
    return success_response(order_to_dict(order))


# ============================================================================
# WISHLIST
# ============================================================================

@csrf_exempt
def wishlist_get(request):
    """GET /api/wishlist - Get user's wishlist."""
    if request.method != 'GET':
        return error_response('Method not allowed', 405)

    user = get_auth_user(request)
    if not user:
        return error_response('Unauthorized', 401)

    try:
        wishlist = Wishlist.objects.get(userId=user['id'])
        return success_response(wishlist_to_dict(wishlist, include_items=True))
    except Wishlist.DoesNotExist:
        return success_response({'id': None, 'items': []})


@csrf_exempt
def wishlist_add(request):
    """POST /api/wishlist/add - Add product to wishlist."""
    if request.method != 'POST':
        return error_response('Method not allowed', 405)

    user = get_auth_user(request)
    if not user:
        return error_response('Unauthorized', 401)

    data, err = parse_json_body(request)
    if err:
        return error_response(err, 400)

    product_id = data.get('productId', '')
    if not product_id:
        return error_response('Product ID is required', 400)

    # Verify product exists
    if not Product.objects.filter(id=product_id).exists():
        return error_response('Product not found', 404)

    # Get or create wishlist
    wishlist, _ = Wishlist.objects.get_or_create(
        userId_id=user['id'],
        defaults={'id': generate_id(), 'createdAt': now_ms(), 'updatedAt': now_ms()}
    )

    # Check if already in wishlist
    if WishlistItem.objects.filter(wishlistId=wishlist.id, productId_id=product_id).exists():
        return error_response('Product already in wishlist', 400)

    WishlistItem.objects.create(
        id=generate_id(),
        wishlistId=wishlist,
        productId_id=product_id,
        createdAt=now_ms(),
    )

    wishlist.updatedAt = now_ms()
    wishlist.save()

    return success_response(wishlist_to_dict(wishlist, include_items=True))


@csrf_exempt
def wishlist_remove(request):
    """DELETE /api/wishlist/remove - Remove product from wishlist."""
    if request.method != 'DELETE':
        return error_response('Method not allowed', 405)

    user = get_auth_user(request)
    if not user:
        return error_response('Unauthorized', 401)

    # Try body first, then query params
    product_id = None
    try:
        data, _ = parse_json_body(request)
        if data:
            product_id = data.get('productId')
    except Exception:
        pass

    if not product_id:
        product_id = request.GET.get('productId', '')

    if not product_id:
        return error_response('Product ID is required', 400)

    try:
        wishlist = Wishlist.objects.get(userId=user['id'])
    except Wishlist.DoesNotExist:
        return error_response('Wishlist not found', 404)

    WishlistItem.objects.filter(wishlistId=wishlist.id, productId_id=product_id).delete()

    wishlist.updatedAt = now_ms()
    wishlist.save()

    return success_response(wishlist_to_dict(wishlist, include_items=True))


# ============================================================================
# REVIEWS
# ============================================================================

@csrf_exempt
def reviews_list(request):
    """GET /api/reviews?productId= - Get reviews for a product. POST /api/reviews - Create review."""
    if request.method == 'GET':
        return _reviews_get(request)
    elif request.method == 'POST':
        return _reviews_create(request)
    else:
        return error_response('Method not allowed', 405)


def _reviews_get(request):
    """Get reviews for a product."""
    product_id = request.GET.get('productId', '')
    if not product_id:
        return error_response('Product ID is required', 400)

    reviews = Review.objects.filter(productId=product_id).select_related('userId').order_by('-createdAt')
    reviews_data = [review_to_dict(r, include_user=True) for r in reviews]

    # Calculate stats
    total = len(reviews_data)
    if total > 0:
        avg_rating = sum(r['rating'] for r in reviews_data) / total
        distribution = {
            '5': sum(1 for r in reviews_data if r['rating'] == 5),
            '4': sum(1 for r in reviews_data if r['rating'] == 4),
            '3': sum(1 for r in reviews_data if r['rating'] == 3),
            '2': sum(1 for r in reviews_data if r['rating'] == 2),
            '1': sum(1 for r in reviews_data if r['rating'] == 1),
        }
    else:
        avg_rating = 0
        distribution = {'5': 0, '4': 0, '3': 0, '2': 0, '1': 0}

    return success_response({
        'reviews': reviews_data,
        'stats': {
            'total': total,
            'averageRating': round(avg_rating, 1),
            'distribution': distribution,
        },
    })


def _reviews_create(request):
    """Create a review."""
    user = get_auth_user(request)
    if not user:
        return error_response('Unauthorized', 401)

    data, err = parse_json_body(request)
    if err:
        return error_response(err, 400)

    product_id = data.get('productId', '')
    rating = data.get('rating')
    title = data.get('title', '')
    comment = data.get('comment')

    if not product_id or rating is None:
        return error_response('Product ID and rating are required', 400)

    try:
        rating = int(rating)
        if rating < 1 or rating > 5:
            return error_response('Rating must be between 1 and 5', 400)
    except (ValueError, TypeError):
        return error_response('Rating must be between 1 and 5', 400)

    # Check product exists
    if not Product.objects.filter(id=product_id).exists():
        return error_response('Product not found', 404)

    # Check if already reviewed
    if Review.objects.filter(productId=product_id, userId=user['id']).exists():
        return error_response('You have already reviewed this product', 400)

    current_time = now_ms()
    review = Review.objects.create(
        id=generate_id(),
        productId_id=product_id,
        userId_id=user['id'],
        rating=rating,
        title=title or '',
        comment=comment,
        createdAt=current_time,
        updatedAt=current_time,
    )

    # Update product rating and review count
    all_reviews = Review.objects.filter(productId=product_id)
    review_count = all_reviews.count()
    avg_rating = sum(r.rating for r in all_reviews) / review_count if review_count > 0 else 0

    Product.objects.filter(id=product_id).update(
        rating=round(avg_rating, 1),
        reviewCount=review_count,
    )

    review = Review.objects.select_related('userId').get(id=review.id)
    return success_response(review_to_dict(review, include_user=True), status=201)


# ============================================================================
# ADDRESSES
# ============================================================================

@csrf_exempt
def addresses_list(request):
    """GET /api/addresses - List user's addresses. POST /api/addresses - Create address."""
    if request.method == 'GET':
        return _addresses_get(request)
    elif request.method == 'POST':
        return _addresses_create(request)
    else:
        return error_response('Method not allowed', 405)


def _addresses_get(request):
    """List user's addresses."""
    user = get_auth_user(request)
    if not user:
        return error_response('Unauthorized', 401)

    addresses = Address.objects.filter(userId=user['id']).order_by('-isDefault')
    return success_response([address_to_dict(a) for a in addresses])


def _addresses_create(request):
    """Create an address."""
    user = get_auth_user(request)
    if not user:
        return error_response('Unauthorized', 401)

    data, err = parse_json_body(request)
    if err:
        return error_response(err, 400)

    first_name = data.get('firstName', '')
    last_name = data.get('lastName', '')
    phone = data.get('phone', '')
    street = data.get('street', '')
    city = data.get('city', '')
    state = data.get('state', '')
    zip_code = data.get('zipCode', '')
    country = data.get('country', 'Madagascar')
    label = data.get('label', '')
    is_default = data.get('isDefault', False)

    if not first_name or not last_name or not street or not city or not zip_code:
        return error_response('First name, last name, street, city, and zip code are required', 400)

    # If this is default, unset other defaults
    if is_default:
        Address.objects.filter(userId=user['id'], isDefault=True).update(isDefault=False)

    current_time = now_ms()
    address = Address.objects.create(
        id=generate_id(),
        userId_id=user['id'],
        label=label,
        firstName=first_name,
        lastName=last_name,
        phone=phone,
        street=street,
        city=city,
        state=state,
        zipCode=zip_code,
        country=country,
        isDefault=is_default,
        createdAt=current_time,
        updatedAt=current_time,
    )

    return success_response(address_to_dict(address), status=201)


@csrf_exempt
def address_detail(request, address_id):
    """PUT /api/addresses/{id} - Update address. DELETE /api/addresses/{id} - Delete address."""
    if request.method == 'PUT':
        return _address_update(request, address_id)
    elif request.method == 'DELETE':
        return _address_delete(request, address_id)
    else:
        return error_response('Method not allowed', 405)


def _address_update(request, address_id):
    """Update an address."""
    user = get_auth_user(request)
    if not user:
        return error_response('Unauthorized', 401)

    try:
        address = Address.objects.get(id=address_id)
    except Address.DoesNotExist:
        return error_response('Address not found', 404)

    if address.userId_id != user['id']:
        return error_response('Address not found', 404)

    data, err = parse_json_body(request)
    if err:
        return error_response(err, 400)

    # If setting as default, unset other defaults
    is_default = data.get('isDefault')
    if is_default:
        Address.objects.filter(userId=user['id'], isDefault=True).update(isDefault=False)

    update_fields = {'updatedAt': now_ms()}
    if 'label' in data:
        update_fields['label'] = data['label']
    if 'firstName' in data and data['firstName']:
        update_fields['firstName'] = data['firstName']
    if 'lastName' in data and data['lastName']:
        update_fields['lastName'] = data['lastName']
    if 'phone' in data:
        update_fields['phone'] = data['phone']
    if 'street' in data and data['street']:
        update_fields['street'] = data['street']
    if 'city' in data and data['city']:
        update_fields['city'] = data['city']
    if 'state' in data:
        update_fields['state'] = data['state']
    if 'zipCode' in data and data['zipCode']:
        update_fields['zipCode'] = data['zipCode']
    if 'country' in data:
        update_fields['country'] = data['country']
    if 'isDefault' in data:
        update_fields['isDefault'] = data['isDefault']

    Address.objects.filter(id=address_id).update(**update_fields)
    address.refresh_from_db()

    return success_response(address_to_dict(address))


def _address_delete(request, address_id):
    """Delete an address."""
    user = get_auth_user(request)
    if not user:
        return error_response('Unauthorized', 401)

    try:
        address = Address.objects.get(id=address_id)
    except Address.DoesNotExist:
        return error_response('Address not found', 404)

    if address.userId_id != user['id']:
        return error_response('Address not found', 404)

    address.delete()
    return success_response({'message': 'Address deleted successfully'})


# ============================================================================
# SELLER
# ============================================================================

@csrf_exempt
def seller_register(request):
    """POST /api/seller/register - Register as seller."""
    if request.method != 'POST':
        return error_response('Method not allowed', 405)

    user = get_auth_user(request)
    if not user:
        return error_response('Unauthorized', 401)

    # Check if already has a seller profile
    if Seller.objects.filter(userId=user['id']).exists():
        return error_response('Already registered as seller', 400)

    data, err = parse_json_body(request)
    if err:
        return error_response(err, 400)

    shop_name = data.get('shopName', '')
    shop_description = data.get('shopDescription')

    if not shop_name:
        return error_response('Shop name is required', 400)

    # Generate slug
    shop_slug = slugify(shop_name)

    # Check if slug exists
    if Seller.objects.filter(shopSlug=shop_slug).exists():
        return error_response('Shop name already taken', 400)

    current_time = now_ms()
    seller = Seller.objects.create(
        id=generate_id(),
        userId_id=user['id'],
        shopName=shop_name,
        shopSlug=shop_slug,
        shopDescription=shop_description,
        isApproved=False,
        createdAt=current_time,
        updatedAt=current_time,
    )

    # Update user role to SELLER
    User.objects.filter(id=user['id']).update(role='SELLER')

    # Notify admins
    admins = User.objects.filter(role='ADMIN')
    for admin in admins:
        create_notification(
            admin.id,
            'New Seller Registration',
            f'{user["name"]} has registered as a seller: {shop_name}',
            'INFO',
        )

    return success_response(seller_to_dict(seller), status=201)


@csrf_exempt
def seller_products(request):
    """GET /api/seller/products - List seller's products. POST /api/seller/products - Create product."""
    if request.method == 'GET':
        return _seller_products_get(request)
    elif request.method == 'POST':
        return _seller_products_create(request)
    else:
        return error_response('Method not allowed', 405)


def _seller_products_get(request):
    """List seller's products."""
    user = get_auth_user(request)
    if not user:
        return error_response('Unauthorized', 401)

    try:
        seller = Seller.objects.get(userId=user['id'])
    except Seller.DoesNotExist:
        return error_response('Seller profile not found', 404)

    products = Product.objects.filter(sellerId=seller.id).select_related(
        'categoryId', 'subCategoryId', 'brandId', 'sellerId'
    ).order_by('-createdAt')

    data = []
    for p in products:
        pd = product_to_dict(p, include_category=True, include_variants=True, include_review_ratings_only=True)
        # Add inventory
        inventories = Inventory.objects.filter(productId=p.id)
        pd['inventory'] = [inventory_to_dict(i) for i in inventories]
        # Add order item count
        pd['_count'] = {
            'orderItems': OrderItem.objects.filter(productId=p.id).count(),
        }
        data.append(pd)

    return success_response({
        'seller': seller_to_dict(seller),
        'products': data,
    })


def _seller_products_create(request):
    """Create a product (requires SELLER role)."""
    user = get_auth_user(request)
    if not user:
        return error_response('Unauthorized', 401)

    if user['role'] not in ('SELLER', 'ADMIN'):
        return error_response('Forbidden - Seller role required', 403)

    try:
        seller = Seller.objects.get(userId=user['id'])
    except Seller.DoesNotExist:
        return error_response('Seller profile not found', 403)

    if not seller.isApproved:
        return error_response('Seller profile not found or not approved', 403)

    data, err = parse_json_body(request)
    if err:
        return error_response(err, 400)

    name = data.get('name', '')
    description = data.get('description', '')
    short_desc = data.get('shortDesc')
    price = data.get('price')
    compare_price = data.get('comparePrice')
    category_id = data.get('categoryId', '')
    sub_category_id = data.get('subCategoryId') or None
    brand_id = data.get('brandId') or None
    images = data.get('images', [])
    tags = data.get('tags', [])
    sku = data.get('sku')
    is_featured = data.get('isFeatured', False)
    is_digital = data.get('isDigital', False)
    weight = data.get('weight')
    dimensions = data.get('dimensions')

    if not name or not description or not price or not category_id:
        return error_response('Name, description, price, and category are required', 400)

    current_time = now_ms()
    slug = slugify(name) + '-' + str(current_time)
    product_sku = sku or f"SKU-{current_time}-{uuid.uuid4().hex[:4].upper()}"

    try:
        price = float(price)
    except (ValueError, TypeError):
        return error_response('Invalid price', 400)

    product = Product.objects.create(
        id=generate_id(),
        name=name,
        slug=slug,
        description=description,
        shortDesc=short_desc,
        sku=product_sku,
        price=price,
        comparePrice=float(compare_price) if compare_price else None,
        images=json.dumps(images),
        tags=json.dumps(tags),
        isFeatured=is_featured,
        isDigital=is_digital,
        weight=float(weight) if weight else None,
        dimensions=json.dumps(dimensions) if dimensions else None,
        sellerId=seller,
        categoryId_id=category_id,
        subCategoryId_id=sub_category_id,
        brandId_id=brand_id,
        createdAt=current_time,
        updatedAt=current_time,
    )

    # Create inventory
    Inventory.objects.create(
        id=generate_id(),
        productId=product,
        quantity=0,
        updatedAt=current_time,
    )

    # Notify admins
    notify_admins(
        'Nouveau produit ajouté',
        f'{seller.shopName} a ajouté un nouveau produit : "{name}"',
        'INFO',
        '/admin/products',
    )

    # Return full product
    product = Product.objects.select_related('categoryId', 'subCategoryId', 'brandId', 'sellerId').get(id=product.id)
    variants = ProductVariant.objects.filter(productId=product.id)
    inventories = Inventory.objects.filter(productId=product.id)

    pd = product_to_dict(product, include_category=True, include_subcategory=True,
                         include_brand=True, include_variants=True)
    pd['inventory'] = [inventory_to_dict(i) for i in inventories]

    return success_response(pd, status=201)


@csrf_exempt
def seller_product_detail(request, product_id):
    """PUT /api/seller/products/{id} - Update product."""
    if request.method != 'PUT':
        return error_response('Method not allowed', 405)

    user = get_auth_user(request)
    if not user:
        return error_response('Unauthorized', 401)

    if user['role'] not in ('SELLER', 'ADMIN'):
        return error_response('Forbidden', 403)

    try:
        product = Product.objects.get(id=product_id)
    except Product.DoesNotExist:
        return error_response('Product not found', 404)

    # Check ownership
    if user['role'] == 'SELLER':
        try:
            seller = Seller.objects.get(userId=user['id'])
            if product.sellerId_id != seller.id:
                return error_response('You can only edit your own products', 403)
        except Seller.DoesNotExist:
            return error_response('You can only edit your own products', 403)

    data, err = parse_json_body(request)
    if err:
        return error_response(err, 400)

    update_fields = {'updatedAt': now_ms()}

    if 'name' in data and data['name']:
        update_fields['name'] = data['name']
        update_fields['slug'] = slugify(data['name']) + '-' + str(now_ms())
    if 'description' in data:
        update_fields['description'] = data['description']
    if 'shortDesc' in data:
        update_fields['shortDesc'] = data['shortDesc']
    if 'price' in data and data['price']:
        try:
            update_fields['price'] = float(data['price'])
        except (ValueError, TypeError):
            pass
    if 'comparePrice' in data:
        update_fields['comparePrice'] = float(data['comparePrice']) if data['comparePrice'] else None
    if 'images' in data:
        update_fields['images'] = json.dumps(data['images'])
    if 'tags' in data:
        update_fields['tags'] = json.dumps(data['tags'])
    if 'isActive' in data:
        update_fields['isActive'] = data['isActive']
    if 'isFeatured' in data:
        update_fields['isFeatured'] = data['isFeatured']
    if 'isDigital' in data:
        update_fields['isDigital'] = data['isDigital']
    if 'weight' in data:
        update_fields['weight'] = float(data['weight']) if data['weight'] else None
    if 'dimensions' in data:
        update_fields['dimensions'] = json.dumps(data['dimensions']) if data['dimensions'] else None
    if 'categoryId' in data:
        update_fields['categoryId_id'] = data['categoryId']
    if 'subCategoryId' in data:
        update_fields['subCategoryId_id'] = data['subCategoryId'] or None
    if 'brandId' in data:
        update_fields['brandId_id'] = data['brandId'] or None
    if 'metaTitle' in data:
        update_fields['metaTitle'] = data['metaTitle']
    if 'metaDesc' in data:
        update_fields['metaDesc'] = data['metaDesc']

    Product.objects.filter(id=product_id).update(**update_fields)
    product = Product.objects.select_related(
        'categoryId', 'subCategoryId', 'brandId', 'sellerId'
    ).get(id=product_id)

    pd = product_to_dict(product, include_category=True, include_subcategory=True,
                         include_brand=True, include_variants=True)
    inventories = Inventory.objects.filter(productId=product.id)
    pd['inventory'] = [inventory_to_dict(i) for i in inventories]

    return success_response(pd)


@csrf_exempt
def seller_orders(request):
    """GET /api/seller/orders - List seller's order items."""
    if request.method != 'GET':
        return error_response('Method not allowed', 405)

    user = get_auth_user(request)
    if not user:
        return error_response('Unauthorized', 401)

    if user['role'] not in ('SELLER', 'ADMIN'):
        return error_response('Forbidden', 403)

    try:
        seller = Seller.objects.get(userId=user['id'])
    except Seller.DoesNotExist:
        return error_response('Seller profile not found', 404)

    order_items = OrderItem.objects.filter(
        sellerId=seller.id
    ).select_related(
        'orderId', 'orderId__userId', 'productId', 'variantId'
    ).order_by('-createdAt')

    data = []
    for item in order_items:
        item_data = order_item_to_dict(item, include_product=True, include_variant=True)
        # Add order info
        order = item.orderId
        if order:
            item_data['order'] = {
                'id': order.id,
                'orderNumber': order.orderNumber,
                'status': order.status,
                'createdAt': order.createdAt,
            }
            # Add user info
            order_user = order.userId
            if order_user:
                item_data['order']['user'] = {
                    'id': order_user.id,
                    'name': order_user.name,
                    'email': order_user.email,
                }
            # Add payment info
            try:
                payment = Payment.objects.get(orderId=order.id)
                item_data['order']['payment'] = {
                    'status': payment.status,
                    'method': payment.method,
                }
            except Payment.DoesNotExist:
                item_data['order']['payment'] = None
        data.append(item_data)

    return success_response(data)


@csrf_exempt
def seller_dashboard(request):
    """GET /api/seller/dashboard - Get seller dashboard stats."""
    if request.method != 'GET':
        return error_response('Method not allowed', 405)

    user = get_auth_user(request)
    if not user:
        return error_response('Unauthorized', 401)

    if user['role'] not in ('SELLER', 'ADMIN'):
        return error_response('Forbidden', 403)

    try:
        seller = Seller.objects.get(userId=user['id'])
    except Seller.DoesNotExist:
        return error_response('Seller profile not found', 404)

    total_products = Product.objects.filter(sellerId=seller.id).count()
    active_products = Product.objects.filter(sellerId=seller.id, isActive=True).count()
    total_orders = OrderItem.objects.filter(sellerId=seller.id).count()
    pending_orders = OrderItem.objects.filter(sellerId=seller.id, status='PENDING').count()
    total_revenue = OrderItem.objects.filter(
        sellerId=seller.id
    ).exclude(status='CANCELLED').aggregate(
        total=Coalesce(Sum('totalPrice'), 0)
    )['total']

    # Recent orders
    recent_order_items = OrderItem.objects.filter(
        sellerId=seller.id
    ).select_related('orderId', 'orderId__userId', 'productId').order_by('-createdAt')[:5]

    recent_orders = []
    for item in recent_order_items:
        ri = order_item_to_dict(item, include_product=True)
        if item.orderId:
            ri['order'] = {}
            if item.orderId.userId:
                ri['order']['user'] = {'id': item.orderId.userId.id, 'name': item.orderId.userId.name}
        recent_orders.append(ri)

    # Top selling products
    top_products_data = OrderItem.objects.filter(
        sellerId=seller.id
    ).exclude(status='CANCELLED').values('productId_id').annotate(
        total_qty=Sum('quantity'),
        total_rev=Sum('totalPrice'),
    ).order_by('-total_qty')[:5]

    top_products = []
    for tp in top_products_data:
        try:
            product = Product.objects.get(id=tp['productId_id'])
            top_products.append({
                'id': product.id,
                'name': product.name,
                'images': json.loads(product.images) if product.images else [],
                'price': product.price,
                'totalQuantity': tp['total_qty'],
                'totalRevenue': tp['total_rev'],
            })
        except Product.DoesNotExist:
            pass

    return success_response({
        'seller': {
            'id': seller.id,
            'shopName': seller.shopName,
            'rating': seller.rating,
            'totalSales': seller.totalSales,
            'isApproved': seller.isApproved,
        },
        'stats': {
            'totalProducts': total_products,
            'activeProducts': active_products,
            'totalOrders': total_orders,
            'pendingOrders': pending_orders,
            'totalRevenue': total_revenue,
        },
        'recentOrders': recent_orders,
        'topProducts': top_products,
    })


# ============================================================================
# ADMIN
# ============================================================================

@csrf_exempt
def admin_stats(request):
    """GET /api/admin/stats - Get admin stats."""
    if request.method != 'GET':
        return error_response('Method not allowed', 405)

    user = get_auth_user(request)
    if not user:
        return error_response('Unauthorized', 401)

    if user['role'] != 'ADMIN':
        return error_response('Forbidden - Admin only', 403)

    total_users = User.objects.count()
    total_sellers = Seller.objects.count()
    total_products = Product.objects.filter(isActive=True).count()
    total_orders = Order.objects.count()
    total_revenue = Order.objects.exclude(status='CANCELLED').aggregate(
        total=Coalesce(Sum('totalAmount'), 0)
    )['total']
    pending_sellers = Seller.objects.filter(isApproved=False).count()

    # Orders by status
    orders_by_status = {}
    for row in Order.objects.values('status').annotate(count=Count('id')):
        orders_by_status[row['status']] = row['count']

    # Recent orders
    recent_orders_qs = Order.objects.order_by('-createdAt')[:10]
    recent_orders = []
    for order in recent_orders_qs:
        od = order_to_dict(order, include_user=True)
        # Add items
        items = OrderItem.objects.filter(orderId=order.id).only('id', 'productName', 'quantity', 'totalPrice')
        od['items'] = [{'id': i.id, 'productName': i.productName, 'quantity': i.quantity, 'totalPrice': i.totalPrice} for i in items]
        recent_orders.append(od)

    # Recent users
    recent_users_qs = User.objects.order_by('-createdAt')[:5]
    recent_users = []
    for u in recent_users_qs:
        recent_users.append({
            'id': u.id,
            'name': u.name,
            'email': u.email,
            'role': u.role,
            'createdAt': u.createdAt,
            'isActive': u.isActive,
        })

    return success_response({
        'totalUsers': total_users,
        'totalSellers': total_sellers,
        'totalProducts': total_products,
        'totalOrders': total_orders,
        'totalRevenue': total_revenue,
        'pendingSellers': pending_sellers,
        'ordersByStatus': orders_by_status,
        'recentOrders': recent_orders,
        'recentUsers': recent_users,
    })


@csrf_exempt
def admin_users(request):
    """GET /api/admin/users - List all users."""
    if request.method != 'GET':
        return error_response('Method not allowed', 405)

    user = get_auth_user(request)
    if not user:
        return error_response('Unauthorized', 401)

    if user['role'] != 'ADMIN':
        return error_response('Forbidden - Admin only', 403)

    role_filter = request.GET.get('role', '')
    search = request.GET.get('search', '')
    page = int(request.GET.get('page', '1'))
    limit = int(request.GET.get('limit', '20'))

    qs = User.objects.all()

    if role_filter:
        qs = qs.filter(role=role_filter)

    if search:
        qs = qs.filter(Q(name__icontains=search) | Q(email__icontains=search))

    qs = qs.order_by('-createdAt')
    total = qs.count()
    total_pages = math.ceil(total / limit) if limit > 0 else 1
    offset = (page - 1) * limit
    users = qs[offset:offset + limit]

    users_data = [user_to_dict(u, include_counts=True) for u in users]

    return success_response({
        'users': users_data,
        'pagination': {
            'page': page,
            'limit': limit,
            'total': total,
            'totalPages': total_pages,
        },
    })


@csrf_exempt
def admin_sellers(request):
    """GET /api/admin/sellers - List all sellers."""
    if request.method != 'GET':
        return error_response('Method not allowed', 405)

    user = get_auth_user(request)
    if not user:
        return error_response('Unauthorized', 401)

    if user['role'] != 'ADMIN':
        return error_response('Forbidden - Admin only', 403)

    sellers = Seller.objects.select_related('userId').order_by('-createdAt')
    data = []
    for s in sellers:
        sd = seller_to_dict(s, include_user=True, include_product_count=True)
        data.append(sd)

    return success_response(data)


@csrf_exempt
def admin_seller_approve(request, seller_id):
    """PUT /api/admin/sellers/{id}/approve - Approve/reject seller."""
    if request.method != 'PUT':
        return error_response('Method not allowed', 405)

    user = get_auth_user(request)
    if not user:
        return error_response('Unauthorized', 401)

    if user['role'] != 'ADMIN':
        return error_response('Forbidden - Admin only', 403)

    data, err = parse_json_body(request)
    if err:
        return error_response(err, 400)

    action = data.get('action', '')

    if action not in ('approve', 'reject'):
        return error_response('Action must be "approve" or "reject"', 400)

    try:
        seller = Seller.objects.select_related('userId').get(id=seller_id)
    except Seller.DoesNotExist:
        return error_response('Seller not found', 404)

    approved = action == 'approve'
    Seller.objects.filter(id=seller_id).update(isApproved=approved, updatedAt=now_ms())

    # If rejected, revert user role to CLIENT
    if not approved:
        User.objects.filter(id=seller.userId_id).update(role='CLIENT')

    # Notify the seller
    create_notification(
        seller.userId_id,
        'Seller Account Approved' if approved else 'Seller Account Rejected',
        f'Your shop "{seller.shopName}" has been approved! You can now start selling.' if approved else f'Your shop "{seller.shopName}" application has been rejected.',
        'SUCCESS' if approved else 'WARNING',
    )

    seller.refresh_from_db()
    return success_response(seller_to_dict(seller))


@csrf_exempt
def admin_orders(request):
    """GET /api/admin/orders - List all orders for admin."""
    if request.method != 'GET':
        return error_response('Method not allowed', 405)

    user = get_auth_user(request)
    if not user:
        return error_response('Unauthorized', 401)

    if user['role'] != 'ADMIN':
        return error_response('Forbidden - Admin only', 403)

    status_filter = request.GET.get('status', '')
    page = int(request.GET.get('page', '1'))
    limit = int(request.GET.get('limit', '20'))

    qs = Order.objects.all()

    if status_filter:
        qs = qs.filter(status=status_filter)

    qs = qs.order_by('-createdAt')
    total = qs.count()
    total_pages = math.ceil(total / limit) if limit > 0 else 1
    offset = (page - 1) * limit
    orders = qs[offset:offset + limit]

    data = []
    for order in orders:
        od = order_to_dict(order, include_items=True, include_payment=True, include_user=True)
        data.append(od)

    return success_response({
        'orders': data,
        'pagination': {
            'page': page,
            'limit': limit,
            'total': total,
            'totalPages': total_pages,
        },
    })


# ============================================================================
# NOTIFICATIONS
# ============================================================================

@csrf_exempt
def notifications_list(request):
    """GET /api/notifications - List user's notifications."""
    if request.method != 'GET':
        return error_response('Method not allowed', 405)

    user = get_auth_user(request)
    if not user:
        return error_response('Unauthorized', 401)

    notifications = Notification.objects.filter(
        userId=user['id']
    ).order_by('-createdAt')[:50]

    notifications_data = [notification_to_dict(n) for n in notifications]
    unread_count = sum(1 for n in notifications_data if not n['isRead'])

    return success_response({
        'notifications': notifications_data,
        'unreadCount': unread_count,
    })


@csrf_exempt
def notification_read(request, notification_id):
    """PUT /api/notifications/{id}/read - Mark notification as read."""
    if request.method != 'PUT':
        return error_response('Method not allowed', 405)

    user = get_auth_user(request)
    if not user:
        return error_response('Unauthorized', 401)

    try:
        notification = Notification.objects.get(id=notification_id)
    except Notification.DoesNotExist:
        return error_response('Notification not found', 404)

    if notification.userId_id != user['id']:
        return error_response('Notification not found', 404)

    notification.isRead = True
    notification.save()

    return success_response(notification_to_dict(notification))


@csrf_exempt
def notifications_read_all(request):
    """PUT /api/notifications/read-all - Mark all notifications as read."""
    if request.method not in ('PUT', 'POST'):
        return error_response('Method not allowed', 405)

    user = get_auth_user(request)
    if not user:
        return error_response('Unauthorized', 401)

    Notification.objects.filter(userId=user['id'], isRead=False).update(isRead=True)

    return success_response({'message': 'All notifications marked as read'})


# ============================================================================
# COUPONS
# ============================================================================

@csrf_exempt
def coupons_validate(request):
    """POST /api/coupons/validate - Validate coupon code."""
    if request.method != 'POST':
        return error_response('Method not allowed', 405)

    data, err = parse_json_body(request)
    if err:
        return error_response(err, 400)

    code = data.get('code', '')
    cart_total = data.get('cartTotal')

    if not code or cart_total is None:
        return error_response('Coupon code and cart total are required', 400)

    try:
        coupon = Coupon.objects.get(code=code)
    except Coupon.DoesNotExist:
        return error_response('Invalid coupon code', 404)

    if not coupon.isActive:
        return error_response('Coupon is no longer active', 400)

    current_time_ms = now_ms()
    if coupon.startDate > current_time_ms:
        return error_response('Coupon is not yet active', 400)

    if coupon.endDate < current_time_ms:
        return error_response('Coupon has expired', 400)

    if coupon.maxUses and coupon.usedCount >= coupon.maxUses:
        return error_response('Coupon has reached maximum uses', 400)

    if cart_total < coupon.minPurchase:
        return error_response(f'Minimum purchase of {coupon.minPurchase} required', 400)

    discount_amount = 0

    if coupon.type == 'PERCENTAGE':
        discount_amount = cart_total * (coupon.value / 100)
        if coupon.maxDiscount:
            discount_amount = min(discount_amount, coupon.maxDiscount)
    elif coupon.type == 'FIXED_AMOUNT':
        discount_amount = coupon.value
    elif coupon.type == 'FREE_SHIPPING':
        discount_amount = 0  # Shipping discount handled separately

    discount_amount = round(discount_amount, 2)

    return success_response({
        'code': coupon.code,
        'type': coupon.type,
        'value': coupon.value,
        'discountAmount': discount_amount,
        'minPurchase': coupon.minPurchase,
        'maxDiscount': coupon.maxDiscount,
        'freeShipping': coupon.type == 'FREE_SHIPPING',
    })


# ============================================================================
# PROMOTIONS
# ============================================================================

@csrf_exempt
def promotions_active(request):
    """GET /api/promotions/active - Get active promotions."""
    if request.method != 'GET':
        return error_response('Method not allowed', 405)

    scope = request.GET.get('scope', '')
    category_id = request.GET.get('categoryId', '')
    seller_id = request.GET.get('sellerId', '')
    page = int(request.GET.get('page', '1'))
    limit = int(request.GET.get('limit', '20'))

    current_time_ms = now_ms()

    qs = Promotion.objects.filter(
        isActive=True,
        startDate__lte=current_time_ms,
        endDate__gte=current_time_ms,
    ).select_related('sellerId', 'categoryId')

    if scope:
        qs = qs.filter(scope=scope)
    if category_id:
        qs = qs.filter(categoryId_id=category_id)
    if seller_id:
        qs = qs.filter(sellerId_id=seller_id)

    qs = qs.order_by('-createdAt')
    total = qs.count()
    total_pages = math.ceil(total / limit) if limit > 0 else 1
    offset = (page - 1) * limit
    promotions = qs[offset:offset + limit]

    data = []
    for p in promotions:
        data.append(promotion_to_dict(p, include_seller=True, include_category=True, include_products=True))

    return success_response({
        'promotions': data,
        'pagination': {
            'page': page,
            'limit': limit,
            'total': total,
            'totalPages': total_pages,
        },
    })


@csrf_exempt
def promotions_list(request):
    """GET /api/promotions - List promotions. POST /api/promotions - Create promotion."""
    if request.method == 'GET':
        return _promotions_list_get(request)
    elif request.method == 'POST':
        return _promotions_create(request)
    else:
        return error_response('Method not allowed', 405)


def _promotions_list_get(request):
    """List promotions based on user role."""
    user = get_auth_user(request)

    page = int(request.GET.get('page', '1'))
    limit = int(request.GET.get('limit', '20'))
    scope = request.GET.get('scope', '')
    is_active = request.GET.get('isActive', '')

    offset = (page - 1) * limit
    current_time_ms = now_ms()

    if not user:
        # Public: only active promotions
        qs = Promotion.objects.filter(
            isActive=True,
            startDate__lte=current_time_ms,
            endDate__gte=current_time_ms,
        ).select_related('sellerId', 'categoryId')
    elif user['role'] == 'ADMIN':
        qs = Promotion.objects.select_related('sellerId', 'categoryId')
        if is_active is not None and is_active != '':
            qs = qs.filter(isActive=is_active == 'true')
    elif user['role'] == 'SELLER':
        try:
            seller = Seller.objects.get(userId=user['id'])
            qs = Promotion.objects.filter(sellerId=seller.id).select_related('categoryId')
            if is_active is not None and is_active != '':
                qs = qs.filter(isActive=is_active == 'true')
        except Seller.DoesNotExist:
            return error_response('Seller profile not found', 404)
    else:
        # Regular client: same as public
        qs = Promotion.objects.filter(
            isActive=True,
            startDate__lte=current_time_ms,
            endDate__gte=current_time_ms,
        ).select_related('sellerId', 'categoryId')

    if scope:
        qs = qs.filter(scope=scope)

    qs = qs.order_by('-createdAt')
    total = qs.count()
    total_pages = math.ceil(total / limit) if limit > 0 else 1
    promotions = qs[offset:offset + limit]

    data = []
    for p in promotions:
        pd = promotion_to_dict(p, include_seller=True, include_category=True, include_products=True)
        data.append(pd)

    return success_response({
        'promotions': data,
        'pagination': {
            'page': page,
            'limit': limit,
            'total': total,
            'totalPages': total_pages,
        },
    })


def _promotions_create(request):
    """Create a promotion (requires seller or admin)."""
    user = get_auth_user(request)
    if not user:
        return error_response('Unauthorized', 401)

    if user['role'] not in ('SELLER', 'ADMIN'):
        return error_response('Forbidden - Seller or Admin role required', 403)

    seller_id = None
    if user['role'] == 'SELLER':
        try:
            seller = Seller.objects.get(userId=user['id'])
            if not seller.isApproved:
                return error_response('Seller profile not found or not approved', 403)
            seller_id = seller.id
        except Seller.DoesNotExist:
            return error_response('Seller profile not found or not approved', 403)

    data, err = parse_json_body(request)
    if err:
        return error_response(err, 400)

    name = data.get('name', '')
    description = data.get('description')
    p_type = data.get('type', '')
    value = data.get('value')
    min_purchase = data.get('minPurchase', 0)
    max_discount = data.get('maxDiscount')
    start_date = data.get('startDate')
    end_date = data.get('endDate')
    scope = data.get('scope', '')
    category_id = data.get('categoryId')
    product_ids = data.get('productIds', [])
    is_active = data.get('isActive', True)

    if not name or not p_type or value is None or not start_date or not end_date or not scope:
        return error_response('Name, type, value, startDate, endDate, and scope are required', 400)

    valid_types = ['PERCENTAGE', 'FIXED_AMOUNT', 'FREE_SHIPPING']
    if p_type not in valid_types:
        return error_response(f'Type must be one of: {", ".join(valid_types)}', 400)

    valid_scopes = ['GLOBAL', 'CATEGORY', 'PRODUCT', 'SELLER']
    if scope not in valid_scopes:
        return error_response(f'Scope must be one of: {", ".join(valid_scopes)}', 400)

    # Parse dates (expecting millisecond timestamps)
    try:
        start_ts = int(start_date) if isinstance(start_date, (int, str)) and str(start_date).isdigit() else int(float(start_date))
        end_ts = int(end_date) if isinstance(end_date, (int, str)) and str(end_date).isdigit() else int(float(end_date))
    except (ValueError, TypeError):
        return error_response('Invalid start or end date', 400)

    if end_ts <= start_ts:
        return error_response('End date must be after start date', 400)

    try:
        value = float(value)
    except (ValueError, TypeError):
        return error_response('Invalid value', 400)

    if p_type == 'PERCENTAGE' and (value < 0 or value > 100):
        return error_response('Percentage value must be between 0 and 100', 400)

    if value < 0:
        return error_response('Value must be non-negative', 400)

    if scope == 'CATEGORY' and not category_id:
        return error_response('categoryId is required when scope is CATEGORY', 400)

    if scope == 'PRODUCT' and (not product_ids or len(product_ids) == 0):
        return error_response('productIds is required when scope is PRODUCT', 400)

    current_time = now_ms()
    promotion = Promotion.objects.create(
        id=generate_id(),
        name=name,
        description=description,
        type=p_type,
        value=value,
        minPurchase=float(min_purchase) if min_purchase else 0,
        maxDiscount=float(max_discount) if max_discount else None,
        startDate=start_ts,
        endDate=end_ts,
        isActive=is_active,
        scope=scope,
        sellerId_id=seller_id,
        categoryId_id=category_id or None,
        createdAt=current_time,
        updatedAt=current_time,
    )

    # Connect products via through model
    if product_ids:
        for pid in product_ids:
            if Product.objects.filter(id=pid).exists():
                ProductToPromotion.objects.create(
                    id=generate_id(),
                    A=promotion,
                    B_id=pid,
                )

    # Notify admins
    notify_admins(
        'Nouvelle promotion créée',
        f'La promotion "{name}" a été créée par un vendeur.',
        'PROMO',
        '/admin/promotions',
    )

    return success_response(
        promotion_to_dict(promotion, include_seller=True, include_category=True, include_products=True),
        status=201,
    )


@csrf_exempt
def promotion_detail(request, promotion_id):
    """GET /api/promotions/{id} - Get promotion detail. PUT - Update. DELETE - Delete."""
    if request.method == 'GET':
        return _promotion_get(request, promotion_id)
    elif request.method == 'PUT':
        return _promotion_update(request, promotion_id)
    elif request.method == 'DELETE':
        return _promotion_delete(request, promotion_id)
    else:
        return error_response('Method not allowed', 405)


def _promotion_get(request, promotion_id):
    """Get promotion detail."""
    try:
        promotion = Promotion.objects.select_related('sellerId', 'categoryId').get(id=promotion_id)
    except Promotion.DoesNotExist:
        return error_response('Promotion not found', 404)

    if not promotion.isActive:
        user = get_auth_user(request)
        if not user:
            return error_response('Promotion not found', 404)
        if user['role'] != 'ADMIN':
            try:
                seller = Seller.objects.get(userId=user['id'])
                if promotion.sellerId_id != seller.id:
                    return error_response('Promotion not found', 404)
            except Seller.DoesNotExist:
                return error_response('Promotion not found', 404)

    return success_response(
        promotion_to_dict(promotion, include_seller=True, include_category=True, include_products=True)
    )


def _promotion_update(request, promotion_id):
    """Update a promotion."""
    user = get_auth_user(request)
    if not user:
        return error_response('Unauthorized', 401)

    if user['role'] not in ('SELLER', 'ADMIN'):
        return error_response('Forbidden - Seller or Admin role required', 403)

    try:
        promotion = Promotion.objects.get(id=promotion_id)
    except Promotion.DoesNotExist:
        return error_response('Promotion not found', 404)

    if user['role'] == 'SELLER':
        try:
            seller = Seller.objects.get(userId=user['id'])
            if promotion.sellerId_id != seller.id:
                return error_response('You can only update your own promotions', 403)
        except Seller.DoesNotExist:
            return error_response('You can only update your own promotions', 403)

    data, err = parse_json_body(request)
    if err:
        return error_response(err, 400)

    update_fields = {'updatedAt': now_ms()}

    if 'name' in data:
        update_fields['name'] = data['name']
    if 'description' in data:
        update_fields['description'] = data['description'] or None
    if 'type' in data:
        valid_types = ['PERCENTAGE', 'FIXED_AMOUNT', 'FREE_SHIPPING']
        if data['type'] not in valid_types:
            return error_response(f'Type must be one of: {", ".join(valid_types)}', 400)
        update_fields['type'] = data['type']
    if 'value' in data:
        try:
            val = float(data['value'])
            if val < 0:
                return error_response('Value must be a non-negative number', 400)
            update_fields['value'] = val
        except (ValueError, TypeError):
            return error_response('Invalid value', 400)
    if 'minPurchase' in data:
        update_fields['minPurchase'] = float(data['minPurchase']) or 0
    if 'maxDiscount' in data:
        update_fields['maxDiscount'] = float(data['maxDiscount']) if data['maxDiscount'] else None
    if 'startDate' in data:
        try:
            update_fields['startDate'] = int(data['startDate'])
        except (ValueError, TypeError):
            return error_response('Invalid start date', 400)
    if 'endDate' in data:
        try:
            update_fields['endDate'] = int(data['endDate'])
        except (ValueError, TypeError):
            return error_response('Invalid end date', 400)
    if 'isActive' in data:
        update_fields['isActive'] = data['isActive']
    if 'scope' in data:
        valid_scopes = ['GLOBAL', 'CATEGORY', 'PRODUCT', 'SELLER']
        if data['scope'] not in valid_scopes:
            return error_response(f'Scope must be one of: {", ".join(valid_scopes)}', 400)
        update_fields['scope'] = data['scope']
    if 'categoryId' in data:
        update_fields['categoryId_id'] = data['categoryId'] or None

    Promotion.objects.filter(id=promotion_id).update(**update_fields)

    # Handle product connections
    if 'productIds' in data:
        ProductToPromotion.objects.filter(A_id=promotion_id).delete()
        for pid in data['productIds']:
            if Product.objects.filter(id=pid).exists():
                ProductToPromotion.objects.create(
                    id=generate_id(),
                    A_id=promotion_id,
                    B_id=pid,
                )

    promotion = Promotion.objects.select_related('sellerId', 'categoryId').get(id=promotion_id)
    return success_response(
        promotion_to_dict(promotion, include_seller=True, include_category=True, include_products=True)
    )


def _promotion_delete(request, promotion_id):
    """Delete a promotion."""
    user = get_auth_user(request)
    if not user:
        return error_response('Unauthorized', 401)

    if user['role'] not in ('SELLER', 'ADMIN'):
        return error_response('Forbidden - Seller or Admin role required', 403)

    try:
        promotion = Promotion.objects.get(id=promotion_id)
    except Promotion.DoesNotExist:
        return error_response('Promotion not found', 404)

    if user['role'] == 'SELLER':
        try:
            seller = Seller.objects.get(userId=user['id'])
            if promotion.sellerId_id != seller.id:
                return error_response('You can only delete your own promotions', 403)
        except Seller.DoesNotExist:
            return error_response('You can only delete your own promotions', 403)

    # Disconnect all products
    ProductToPromotion.objects.filter(A_id=promotion_id).delete()
    promotion.delete()

    return success_response({'id': promotion_id, 'deleted': True})


# ============================================================================
# SHIPPING
# ============================================================================

@csrf_exempt
def shipping_methods(request):
    """GET /api/shipping/methods - List active shipping methods."""
    if request.method != 'GET':
        return error_response('Method not allowed', 405)

    methods = ShippingMethod.objects.filter(isActive=True).order_by('price')
    return success_response([shipping_method_to_dict(m) for m in methods])
