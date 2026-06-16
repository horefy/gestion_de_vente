from django.db import models


class User(models.Model):
    id = models.CharField(max_length=50, primary_key=True)
    email = models.EmailField(unique=True)
    name = models.CharField(max_length=255)
    password = models.CharField(max_length=255, null=True, blank=True)
    image = models.CharField(max_length=500, null=True, blank=True)
    role = models.CharField(max_length=20, default='CLIENT')
    emailVerified = models.IntegerField(null=True, blank=True, db_column='emailVerified')
    isActive = models.BooleanField(default=True, db_column='isActive')
    createdAt = models.IntegerField(null=True, blank=True, db_column='createdAt')
    updatedAt = models.IntegerField(null=True, blank=True, db_column='updatedAt')

    class Meta:
        db_table = 'users'

    def __str__(self):
        return self.name


class Account(models.Model):
    id = models.CharField(max_length=50, primary_key=True)
    userId = models.ForeignKey(User, on_delete=models.CASCADE, db_column='userId')
    type = models.CharField(max_length=255)
    provider = models.CharField(max_length=255)
    providerAccountId = models.CharField(max_length=255, db_column='providerAccountId')
    refresh_token = models.CharField(max_length=500, null=True, blank=True)
    access_token = models.CharField(max_length=500, null=True, blank=True)
    expires_at = models.IntegerField(null=True, blank=True)
    token_type = models.CharField(max_length=255, null=True, blank=True)
    scope = models.CharField(max_length=255, null=True, blank=True)
    id_token = models.TextField(null=True, blank=True)
    session_state = models.CharField(max_length=255, null=True, blank=True)

    class Meta:
        db_table = 'accounts'
        constraints = [
            models.UniqueConstraint(fields=['provider', 'providerAccountId'], name='account_provider_unique'),
        ]

    def __str__(self):
        return f'{self.provider} - {self.providerAccountId}'


class Session(models.Model):
    id = models.CharField(max_length=50, primary_key=True)
    sessionToken = models.CharField(max_length=255, unique=True, db_column='sessionToken')
    userId = models.ForeignKey(User, on_delete=models.CASCADE, db_column='userId')
    expires = models.IntegerField()

    class Meta:
        db_table = 'sessions'

    def __str__(self):
        return self.sessionToken


class VerificationToken(models.Model):
    identifier = models.CharField(max_length=255, primary_key=True)
    token = models.CharField(max_length=255, unique=True)
    expires = models.IntegerField()

    class Meta:
        db_table = 'verification_tokens'
        constraints = [
            models.UniqueConstraint(fields=['identifier', 'token'], name='verification_token_unique'),
        ]

    def __str__(self):
        return self.identifier


class Seller(models.Model):
    id = models.CharField(max_length=50, primary_key=True)
    userId = models.ForeignKey(User, on_delete=models.CASCADE, unique=True, db_column='userId')
    shopName = models.CharField(max_length=255, db_column='shopName')
    shopSlug = models.CharField(max_length=255, unique=True, db_column='shopSlug')
    shopDescription = models.TextField(null=True, blank=True, db_column='shopDescription')
    shopLogo = models.CharField(max_length=500, null=True, blank=True, db_column='shopLogo')
    shopBanner = models.CharField(max_length=500, null=True, blank=True, db_column='shopBanner')
    commission = models.FloatField(default=10.0)
    isApproved = models.BooleanField(default=False, db_column='isApproved')
    isFeatured = models.BooleanField(default=False, db_column='isFeatured')
    rating = models.FloatField(default=0)
    totalSales = models.IntegerField(default=0, db_column='totalSales')
    bankInfo = models.TextField(null=True, blank=True, db_column='bankInfo')
    createdAt = models.IntegerField(null=True, blank=True, db_column='createdAt')
    updatedAt = models.IntegerField(null=True, blank=True, db_column='updatedAt')

    class Meta:
        db_table = 'sellers'

    def __str__(self):
        return self.shopName


class Category(models.Model):
    id = models.CharField(max_length=50, primary_key=True)
    name = models.CharField(max_length=255)
    slug = models.CharField(max_length=255, unique=True)
    description = models.TextField(null=True, blank=True)
    image = models.CharField(max_length=500, null=True, blank=True)
    icon = models.CharField(max_length=255, null=True, blank=True)
    isActive = models.BooleanField(default=True, db_column='isActive')
    sortOrder = models.IntegerField(default=0, db_column='sortOrder')
    parentId = models.ForeignKey('self', on_delete=models.SET_NULL, null=True, blank=True, db_column='parentId')
    createdAt = models.IntegerField(null=True, blank=True, db_column='createdAt')
    updatedAt = models.IntegerField(null=True, blank=True, db_column='updatedAt')

    class Meta:
        db_table = 'categories'

    def __str__(self):
        return self.name


class SubCategory(models.Model):
    id = models.CharField(max_length=50, primary_key=True)
    name = models.CharField(max_length=255)
    slug = models.CharField(max_length=255, unique=True)
    description = models.TextField(null=True, blank=True)
    image = models.CharField(max_length=500, null=True, blank=True)
    isActive = models.BooleanField(default=True, db_column='isActive')
    sortOrder = models.IntegerField(default=0, db_column='sortOrder')
    categoryId = models.ForeignKey(Category, on_delete=models.CASCADE, db_column='categoryId')
    createdAt = models.IntegerField(null=True, blank=True, db_column='createdAt')
    updatedAt = models.IntegerField(null=True, blank=True, db_column='updatedAt')

    class Meta:
        db_table = 'sub_categories'

    def __str__(self):
        return self.name


class Brand(models.Model):
    id = models.CharField(max_length=50, primary_key=True)
    name = models.CharField(max_length=255)
    slug = models.CharField(max_length=255, unique=True)
    logo = models.CharField(max_length=500, null=True, blank=True)
    description = models.TextField(null=True, blank=True)
    isActive = models.BooleanField(default=True, db_column='isActive')
    createdAt = models.IntegerField(null=True, blank=True, db_column='createdAt')
    updatedAt = models.IntegerField(null=True, blank=True, db_column='updatedAt')

    class Meta:
        db_table = 'brands'

    def __str__(self):
        return self.name


class Product(models.Model):
    id = models.CharField(max_length=50, primary_key=True)
    name = models.CharField(max_length=255)
    slug = models.CharField(max_length=255, unique=True)
    description = models.TextField(null=True, blank=True)
    shortDesc = models.TextField(null=True, blank=True, db_column='shortDesc')
    sku = models.CharField(max_length=100, unique=True)
    price = models.FloatField()
    comparePrice = models.FloatField(null=True, blank=True, db_column='comparePrice')
    costPrice = models.FloatField(null=True, blank=True, db_column='costPrice')
    images = models.TextField(default='[]')
    isActive = models.BooleanField(default=True, db_column='isActive')
    isFeatured = models.BooleanField(default=False, db_column='isFeatured')
    isDigital = models.BooleanField(default=False, db_column='isDigital')
    weight = models.FloatField(null=True, blank=True)
    dimensions = models.CharField(max_length=255, null=True, blank=True)
    metaTitle = models.CharField(max_length=255, null=True, blank=True, db_column='metaTitle')
    metaDesc = models.TextField(null=True, blank=True, db_column='metaDesc')
    tags = models.TextField(default='[]')
    rating = models.FloatField(default=0)
    reviewCount = models.IntegerField(default=0, db_column='reviewCount')
    viewCount = models.IntegerField(default=0, db_column='viewCount')
    salesCount = models.IntegerField(default=0, db_column='salesCount')
    createdAt = models.IntegerField(null=True, blank=True, db_column='createdAt')
    updatedAt = models.IntegerField(null=True, blank=True, db_column='updatedAt')

    sellerId = models.ForeignKey(Seller, on_delete=models.CASCADE, db_column='sellerId')
    categoryId = models.ForeignKey(Category, on_delete=models.CASCADE, db_column='categoryId')
    subCategoryId = models.ForeignKey(SubCategory, on_delete=models.SET_NULL, null=True, blank=True, db_column='subCategoryId')
    brandId = models.ForeignKey(Brand, on_delete=models.SET_NULL, null=True, blank=True, db_column='brandId')

    class Meta:
        db_table = 'products'

    def __str__(self):
        return self.name


class ProductVariant(models.Model):
    id = models.CharField(max_length=50, primary_key=True)
    productId = models.ForeignKey(Product, on_delete=models.CASCADE, db_column='productId')
    sku = models.CharField(max_length=100, unique=True)
    name = models.CharField(max_length=255)
    price = models.FloatField()
    comparePrice = models.FloatField(null=True, blank=True, db_column='comparePrice')
    attributes = models.TextField(default='{}')
    images = models.TextField(default='[]')
    isActive = models.BooleanField(default=True, db_column='isActive')
    createdAt = models.IntegerField(null=True, blank=True, db_column='createdAt')
    updatedAt = models.IntegerField(null=True, blank=True, db_column='updatedAt')

    class Meta:
        db_table = 'product_variants'

    def __str__(self):
        return self.name


class Inventory(models.Model):
    id = models.CharField(max_length=50, primary_key=True)
    productId = models.ForeignKey(Product, on_delete=models.CASCADE, db_column='productId')
    variantId = models.ForeignKey(ProductVariant, on_delete=models.CASCADE, unique=True, null=True, blank=True, db_column='variantId')
    quantity = models.IntegerField(default=0)
    reserved = models.IntegerField(default=0)
    lowStockThreshold = models.IntegerField(default=5, db_column='lowStockThreshold')
    warehouse = models.CharField(max_length=255, default='main')
    updatedAt = models.IntegerField(null=True, blank=True, db_column='updatedAt')

    class Meta:
        db_table = 'inventories'

    def __str__(self):
        return f'Inventory {self.id}'


class Cart(models.Model):
    id = models.CharField(max_length=50, primary_key=True)
    userId = models.ForeignKey(User, on_delete=models.CASCADE, unique=True, db_column='userId')
    createdAt = models.IntegerField(null=True, blank=True, db_column='createdAt')
    updatedAt = models.IntegerField(null=True, blank=True, db_column='updatedAt')

    class Meta:
        db_table = 'carts'

    def __str__(self):
        return f'Cart {self.id}'


class CartItem(models.Model):
    id = models.CharField(max_length=50, primary_key=True)
    cartId = models.ForeignKey(Cart, on_delete=models.CASCADE, db_column='cartId')
    productId = models.ForeignKey(Product, on_delete=models.CASCADE, db_column='productId')
    variantId = models.ForeignKey(ProductVariant, on_delete=models.SET_NULL, null=True, blank=True, db_column='variantId')
    quantity = models.IntegerField(default=1)
    createdAt = models.IntegerField(null=True, blank=True, db_column='createdAt')
    updatedAt = models.IntegerField(null=True, blank=True, db_column='updatedAt')

    class Meta:
        db_table = 'cart_items'
        constraints = [
            models.UniqueConstraint(fields=['cartId', 'productId', 'variantId'], name='cart_item_unique'),
        ]

    def __str__(self):
        return f'CartItem {self.id}'


class Coupon(models.Model):
    id = models.CharField(max_length=50, primary_key=True)
    code = models.CharField(max_length=100, unique=True)
    description = models.TextField(null=True, blank=True)
    type = models.CharField(max_length=50)
    value = models.FloatField()
    minPurchase = models.FloatField(default=0, db_column='minPurchase')
    maxDiscount = models.FloatField(null=True, blank=True, db_column='maxDiscount')
    maxUses = models.IntegerField(null=True, blank=True, db_column='maxUses')
    usedCount = models.IntegerField(default=0, db_column='usedCount')
    startDate = models.IntegerField(db_column='startDate')
    endDate = models.IntegerField(db_column='endDate')
    isActive = models.BooleanField(default=True, db_column='isActive')
    scope = models.CharField(max_length=50, default='GLOBAL')
    createdAt = models.IntegerField(null=True, blank=True, db_column='createdAt')
    updatedAt = models.IntegerField(null=True, blank=True, db_column='updatedAt')

    sellerId = models.ForeignKey(Seller, on_delete=models.SET_NULL, null=True, blank=True, db_column='sellerId')

    class Meta:
        db_table = 'coupons'

    def __str__(self):
        return self.code


class Order(models.Model):
    id = models.CharField(max_length=50, primary_key=True)
    orderNumber = models.CharField(max_length=100, unique=True, db_column='orderNumber')
    userId = models.ForeignKey(User, on_delete=models.CASCADE, db_column='userId')
    status = models.CharField(max_length=50, default='PENDING')
    subtotal = models.FloatField()
    shippingCost = models.FloatField(default=0, db_column='shippingCost')
    taxAmount = models.FloatField(default=0, db_column='taxAmount')
    discountAmount = models.FloatField(default=0, db_column='discountAmount')
    totalAmount = models.FloatField(db_column='totalAmount')
    commissionTotal = models.FloatField(default=0, db_column='commissionTotal')
    shippingAddress = models.TextField(db_column='shippingAddress')
    billingAddress = models.TextField(null=True, blank=True, db_column='billingAddress')
    trackingNumber = models.CharField(max_length=255, null=True, blank=True)
    notes = models.TextField(null=True, blank=True)
    couponId = models.ForeignKey(Coupon, on_delete=models.SET_NULL, null=True, blank=True, db_column='couponId')
    cancelledAt = models.IntegerField(null=True, blank=True, db_column='cancelledAt')
    deliveredAt = models.IntegerField(null=True, blank=True, db_column='deliveredAt')
    createdAt = models.IntegerField(null=True, blank=True, db_column='createdAt')
    updatedAt = models.IntegerField(null=True, blank=True, db_column='updatedAt')

    class Meta:
        db_table = 'orders'

    def __str__(self):
        return self.orderNumber


class OrderItem(models.Model):
    id = models.CharField(max_length=50, primary_key=True)
    orderId = models.ForeignKey(Order, on_delete=models.CASCADE, db_column='orderId')
    productId = models.ForeignKey(Product, on_delete=models.CASCADE, db_column='productId')
    variantId = models.ForeignKey(ProductVariant, on_delete=models.SET_NULL, null=True, blank=True, db_column='variantId')
    sellerId = models.ForeignKey(Seller, on_delete=models.CASCADE, db_column='sellerId')
    productName = models.CharField(max_length=255, db_column='productName')
    variantName = models.CharField(max_length=255, null=True, blank=True, db_column='variantName')
    sku = models.CharField(max_length=100)
    quantity = models.IntegerField()
    unitPrice = models.FloatField(db_column='unitPrice')
    totalPrice = models.FloatField(db_column='totalPrice')
    commission = models.FloatField(default=0)
    status = models.CharField(max_length=50, default='PENDING')
    createdAt = models.IntegerField(null=True, blank=True, db_column='createdAt')

    class Meta:
        db_table = 'order_items'

    def __str__(self):
        return f'OrderItem {self.id}'


class Payment(models.Model):
    id = models.CharField(max_length=50, primary_key=True)
    orderId = models.ForeignKey(Order, on_delete=models.CASCADE, unique=True, db_column='orderId')
    amount = models.FloatField()
    currency = models.CharField(max_length=10, default='USD')
    status = models.CharField(max_length=50, default='PENDING')
    method = models.CharField(max_length=50, default='STRIPE')
    stripePaymentId = models.CharField(max_length=255, null=True, blank=True, db_column='stripePaymentId')
    stripeSessionId = models.CharField(max_length=255, null=True, blank=True, db_column='stripeSessionId')
    metadata = models.TextField(null=True, blank=True, db_column='metadata')
    paidAt = models.IntegerField(null=True, blank=True, db_column='paidAt')
    refundedAt = models.IntegerField(null=True, blank=True, db_column='refundedAt')
    createdAt = models.IntegerField(null=True, blank=True, db_column='createdAt')
    updatedAt = models.IntegerField(null=True, blank=True, db_column='updatedAt')

    class Meta:
        db_table = 'payments'

    def __str__(self):
        return f'Payment {self.id}'


class Transaction(models.Model):
    id = models.CharField(max_length=50, primary_key=True)
    type = models.CharField(max_length=50)
    amount = models.FloatField()
    currency = models.CharField(max_length=10, default='USD')
    status = models.CharField(max_length=50, default='COMPLETED')
    orderId = models.CharField(max_length=50, null=True, blank=True, db_column='orderId')
    sellerId = models.CharField(max_length=50, null=True, blank=True, db_column='sellerId')
    userId = models.CharField(max_length=50, null=True, blank=True, db_column='userId')
    description = models.TextField(null=True, blank=True)
    metadata = models.TextField(null=True, blank=True, db_column='metadata')
    createdAt = models.IntegerField(null=True, blank=True, db_column='createdAt')

    class Meta:
        db_table = 'transactions'

    def __str__(self):
        return f'Transaction {self.id}'


class Review(models.Model):
    id = models.CharField(max_length=50, primary_key=True)
    productId = models.ForeignKey(Product, on_delete=models.CASCADE, db_column='productId')
    userId = models.ForeignKey(User, on_delete=models.CASCADE, db_column='userId')
    rating = models.IntegerField()
    title = models.CharField(max_length=255)
    comment = models.TextField(null=True, blank=True)
    images = models.TextField(default='[]')
    isVerified = models.BooleanField(default=False, db_column='isVerified')
    helpfulYes = models.IntegerField(default=0, db_column='helpfulYes')
    helpfulNo = models.IntegerField(default=0, db_column='helpfulNo')
    createdAt = models.IntegerField(null=True, blank=True, db_column='createdAt')
    updatedAt = models.IntegerField(null=True, blank=True, db_column='updatedAt')

    class Meta:
        db_table = 'reviews'
        constraints = [
            models.UniqueConstraint(fields=['productId', 'userId'], name='review_product_user_unique'),
        ]

    def __str__(self):
        return f'Review {self.id}'


class Address(models.Model):
    id = models.CharField(max_length=50, primary_key=True)
    userId = models.ForeignKey(User, on_delete=models.CASCADE, db_column='userId')
    label = models.CharField(max_length=100)
    firstName = models.CharField(max_length=255, db_column='firstName')
    lastName = models.CharField(max_length=255, db_column='lastName')
    phone = models.CharField(max_length=50)
    street = models.CharField(max_length=500)
    city = models.CharField(max_length=255)
    state = models.CharField(max_length=255)
    zipCode = models.CharField(max_length=20, db_column='zipCode')
    country = models.CharField(max_length=255, default='Madagascar')
    isDefault = models.BooleanField(default=False, db_column='isDefault')
    createdAt = models.IntegerField(null=True, blank=True, db_column='createdAt')
    updatedAt = models.IntegerField(null=True, blank=True, db_column='updatedAt')

    class Meta:
        db_table = 'addresses'

    def __str__(self):
        return f'{self.firstName} {self.lastName}'


class Wishlist(models.Model):
    id = models.CharField(max_length=50, primary_key=True)
    userId = models.ForeignKey(User, on_delete=models.CASCADE, unique=True, db_column='userId')
    createdAt = models.IntegerField(null=True, blank=True, db_column='createdAt')
    updatedAt = models.IntegerField(null=True, blank=True, db_column='updatedAt')

    class Meta:
        db_table = 'wishlists'

    def __str__(self):
        return f'Wishlist {self.id}'


class WishlistItem(models.Model):
    id = models.CharField(max_length=50, primary_key=True)
    wishlistId = models.ForeignKey(Wishlist, on_delete=models.CASCADE, db_column='wishlistId')
    productId = models.ForeignKey(Product, on_delete=models.CASCADE, db_column='productId')
    createdAt = models.IntegerField(null=True, blank=True, db_column='createdAt')

    class Meta:
        db_table = 'wishlist_items'
        constraints = [
            models.UniqueConstraint(fields=['wishlistId', 'productId'], name='wishlist_item_unique'),
        ]

    def __str__(self):
        return f'WishlistItem {self.id}'


class ProductComparison(models.Model):
    id = models.CharField(max_length=50, primary_key=True)
    userId = models.ForeignKey(User, on_delete=models.CASCADE, db_column='userId')
    productId = models.ForeignKey(Product, on_delete=models.CASCADE, db_column='productId')
    createdAt = models.IntegerField(null=True, blank=True, db_column='createdAt')

    class Meta:
        db_table = 'product_comparisons'
        constraints = [
            models.UniqueConstraint(fields=['userId', 'productId'], name='product_comparison_unique'),
        ]

    def __str__(self):
        return f'ProductComparison {self.id}'


class Promotion(models.Model):
    id = models.CharField(max_length=50, primary_key=True)
    name = models.CharField(max_length=255)
    description = models.TextField(null=True, blank=True)
    type = models.CharField(max_length=50)
    value = models.FloatField()
    minPurchase = models.FloatField(default=0, db_column='minPurchase')
    maxDiscount = models.FloatField(null=True, blank=True, db_column='maxDiscount')
    startDate = models.IntegerField(db_column='startDate')
    endDate = models.IntegerField(db_column='endDate')
    isActive = models.BooleanField(default=True, db_column='isActive')
    scope = models.CharField(max_length=50, default='GLOBAL')
    createdAt = models.IntegerField(null=True, blank=True, db_column='createdAt')
    updatedAt = models.IntegerField(null=True, blank=True, db_column='updatedAt')

    sellerId = models.ForeignKey(Seller, on_delete=models.SET_NULL, null=True, blank=True, db_column='sellerId')
    categoryId = models.ForeignKey(Category, on_delete=models.SET_NULL, null=True, blank=True, db_column='categoryId')

    class Meta:
        db_table = 'promotions'

    def __str__(self):
        return self.name


class ShippingMethod(models.Model):
    id = models.CharField(max_length=50, primary_key=True)
    name = models.CharField(max_length=255)
    description = models.TextField(null=True, blank=True)
    price = models.FloatField()
    estimatedDays = models.CharField(max_length=50, null=True, blank=True, db_column='estimatedDays')
    isActive = models.BooleanField(default=True, db_column='isActive')
    createdAt = models.IntegerField(null=True, blank=True, db_column='createdAt')
    updatedAt = models.IntegerField(null=True, blank=True, db_column='updatedAt')

    class Meta:
        db_table = 'shipping_methods'

    def __str__(self):
        return self.name


class Notification(models.Model):
    id = models.CharField(max_length=50, primary_key=True)
    userId = models.ForeignKey(User, on_delete=models.CASCADE, db_column='userId')
    title = models.CharField(max_length=255)
    message = models.TextField()
    type = models.CharField(max_length=50, default='INFO')
    isRead = models.BooleanField(default=False, db_column='isRead')
    link = models.CharField(max_length=500, null=True, blank=True)
    createdAt = models.IntegerField(null=True, blank=True, db_column='createdAt')

    class Meta:
        db_table = 'notifications'

    def __str__(self):
        return self.title


class SupportTicket(models.Model):
    id = models.CharField(max_length=50, primary_key=True)
    userId = models.ForeignKey(User, on_delete=models.CASCADE, db_column='userId')
    subject = models.CharField(max_length=255)
    description = models.TextField()
    status = models.CharField(max_length=50, default='OPEN')
    priority = models.CharField(max_length=50, default='MEDIUM')
    category = models.CharField(max_length=100, null=True, blank=True)
    createdAt = models.IntegerField(null=True, blank=True, db_column='createdAt')
    updatedAt = models.IntegerField(null=True, blank=True, db_column='updatedAt')

    class Meta:
        db_table = 'support_tickets'

    def __str__(self):
        return self.subject


class SupportMessage(models.Model):
    id = models.CharField(max_length=50, primary_key=True)
    ticketId = models.ForeignKey(SupportTicket, on_delete=models.CASCADE, db_column='ticketId')
    senderId = models.CharField(max_length=50, db_column='senderId')
    message = models.TextField()
    isStaff = models.BooleanField(default=False, db_column='isStaff')
    createdAt = models.IntegerField(null=True, blank=True, db_column='createdAt')

    class Meta:
        db_table = 'support_messages'

    def __str__(self):
        return f'SupportMessage {self.id}'


class ActivityLog(models.Model):
    id = models.CharField(max_length=50, primary_key=True)
    userId = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, db_column='userId')
    action = models.CharField(max_length=255)
    entity = models.CharField(max_length=255)
    entityId = models.CharField(max_length=50, null=True, blank=True, db_column='entityId')
    metadata = models.TextField(null=True, blank=True, db_column='metadata')
    ipAddress = models.CharField(max_length=50, null=True, blank=True, db_column='ipAddress')
    createdAt = models.IntegerField(null=True, blank=True, db_column='createdAt')

    class Meta:
        db_table = 'activity_logs'

    def __str__(self):
        return f'{self.action} - {self.entity}'


class ProductToPromotion(models.Model):
    id = models.CharField(max_length=50, primary_key=True)
    A = models.ForeignKey(Promotion, on_delete=models.CASCADE, db_column='A')
    B = models.ForeignKey(Product, on_delete=models.CASCADE, db_column='B')

    class Meta:
        db_table = '_ProductToPromotion'

    def __str__(self):
        return f'ProductToPromotion {self.id}'
