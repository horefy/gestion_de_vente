"""
SQLAlchemy database setup and models for the Marketplace API.
Mirrors the Prisma schema at /home/z/my-project/prisma/schema.prisma
"""

from sqlalchemy import (
    Column, String, Integer, Float, Boolean, Text, ForeignKey,
    UniqueConstraint, Index
)
from sqlalchemy.orm import relationship, declarative_base, sessionmaker
from sqlalchemy import create_engine


# We need 'mapped_column' or just column_property for reserved names
# In SQLAlchemy 2.0, we can use Column with a different attribute name
# Using _sa_metadata as the Python attribute, but 'metadata' as the column name

# ============================================
# DATABASE SETUP
# ============================================

DATABASE_URL = "sqlite:////home/z/my-project/db/custom.db"

engine = create_engine(DATABASE_URL, connect_args={"check_same_thread": False})
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


def get_db():
    """Dependency for getting DB sessions."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


# ============================================
# AUTH & USERS
# ============================================

class User(Base):
    __tablename__ = "users"

    id = Column(String, primary_key=True)
    email = Column(String, unique=True, nullable=False)
    name = Column(String, nullable=False)
    password = Column(String, nullable=True)
    image = Column(String, nullable=True)
    role = Column(String, default="CLIENT")
    emailVerified = Column(Integer, nullable=True)
    isActive = Column(Boolean, default=True)
    createdAt = Column(Integer, nullable=True)
    updatedAt = Column(Integer, nullable=True)

    # Relations
    accounts = relationship("Account", back_populates="user", cascade="all, delete-orphan")
    sessions = relationship("Session", back_populates="user", cascade="all, delete-orphan")
    seller = relationship("Seller", back_populates="user", uselist=False, cascade="all, delete-orphan")
    addresses = relationship("Address", back_populates="user", cascade="all, delete-orphan")
    carts = relationship("Cart", back_populates="user", cascade="all, delete-orphan")
    orders = relationship("Order", back_populates="user")
    reviews = relationship("Review", back_populates="user")
    wishlist = relationship("Wishlist", back_populates="user", uselist=False, cascade="all, delete-orphan")
    notifications = relationship("Notification", back_populates="user", cascade="all, delete-orphan")
    activity_logs = relationship("ActivityLog", back_populates="user")
    support_tickets = relationship("SupportTicket", back_populates="user", cascade="all, delete-orphan")
    comparisons = relationship("ProductComparison", back_populates="user", cascade="all, delete-orphan")


class Account(Base):
    __tablename__ = "accounts"

    id = Column(String, primary_key=True)
    userId = Column(String, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    type = Column(String, nullable=False)
    provider = Column(String, nullable=False)
    providerAccountId = Column(String, nullable=False)
    refresh_token = Column(String, nullable=True)
    access_token = Column(String, nullable=True)
    expires_at = Column(Integer, nullable=True)
    token_type = Column(String, nullable=True)
    scope = Column(String, nullable=True)
    id_token = Column(String, nullable=True)
    session_state = Column(String, nullable=True)

    user = relationship("User", back_populates="accounts")

    __table_args__ = (
        UniqueConstraint("provider", "providerAccountId", name="uq_account_provider"),
    )


class Session(Base):
    __tablename__ = "sessions"

    id = Column(String, primary_key=True)
    sessionToken = Column(String, unique=True, nullable=False)
    userId = Column(String, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    expires = Column(Integer, nullable=False)

    user = relationship("User", back_populates="sessions")


class VerificationToken(Base):
    __tablename__ = "verification_tokens"

    identifier = Column(String, primary_key=True)
    token = Column(String, unique=True, nullable=False)
    expires = Column(Integer, nullable=False)

    __table_args__ = (
        UniqueConstraint("identifier", "token", name="uq_verification_token"),
    )


# ============================================
# SELLER / SHOP
# ============================================

class Seller(Base):
    __tablename__ = "sellers"

    id = Column(String, primary_key=True)
    userId = Column(String, ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)
    shopName = Column(String, nullable=False)
    shopSlug = Column(String, unique=True, nullable=False)
    shopDescription = Column(String, nullable=True)
    shopLogo = Column(String, nullable=True)
    shopBanner = Column(String, nullable=True)
    commission = Column(Float, default=10.0)
    isApproved = Column(Boolean, default=False)
    isFeatured = Column(Boolean, default=False)
    rating = Column(Float, default=0)
    totalSales = Column(Integer, default=0)
    bankInfo = Column(String, nullable=True)
    createdAt = Column(Integer, nullable=True)
    updatedAt = Column(Integer, nullable=True)

    user = relationship("User", back_populates="seller")
    products = relationship("Product", back_populates="seller")
    order_items = relationship("OrderItem", back_populates="seller")
    promotions = relationship("Promotion", back_populates="seller")
    coupons = relationship("Coupon", back_populates="seller")


# ============================================
# CATEGORIES & BRANDS
# ============================================

class Category(Base):
    __tablename__ = "categories"

    id = Column(String, primary_key=True)
    name = Column(String, nullable=False)
    slug = Column(String, unique=True, nullable=False)
    description = Column(String, nullable=True)
    image = Column(String, nullable=True)
    icon = Column(String, nullable=True)
    isActive = Column(Boolean, default=True)
    sortOrder = Column(Integer, default=0)
    parentId = Column(String, ForeignKey("categories.id"), nullable=True)
    createdAt = Column(Integer, nullable=True)
    updatedAt = Column(Integer, nullable=True)

    parent = relationship("Category", remote_side=[id], backref="children")
    sub_categories = relationship("SubCategory", back_populates="category", cascade="all, delete-orphan")
    products = relationship("Product", back_populates="category")
    promotions = relationship("Promotion", back_populates="category_rel")


class SubCategory(Base):
    __tablename__ = "sub_categories"

    id = Column(String, primary_key=True)
    name = Column(String, nullable=False)
    slug = Column(String, unique=True, nullable=False)
    description = Column(String, nullable=True)
    image = Column(String, nullable=True)
    isActive = Column(Boolean, default=True)
    sortOrder = Column(Integer, default=0)
    categoryId = Column(String, ForeignKey("categories.id", ondelete="CASCADE"), nullable=False)
    createdAt = Column(Integer, nullable=True)
    updatedAt = Column(Integer, nullable=True)

    category = relationship("Category", back_populates="sub_categories")
    products = relationship("Product", back_populates="subCategory")


class Brand(Base):
    __tablename__ = "brands"

    id = Column(String, primary_key=True)
    name = Column(String, nullable=False)
    slug = Column(String, unique=True, nullable=False)
    logo = Column(String, nullable=True)
    description = Column(String, nullable=True)
    isActive = Column(Boolean, default=True)
    createdAt = Column(Integer, nullable=True)
    updatedAt = Column(Integer, nullable=True)

    products = relationship("Product", back_populates="brand")


# ============================================
# PRODUCTS
# ============================================

# Association table for Promotion <-> Product many-to-many
_ProductToPromotion = Base.metadata.tables.get("_ProductToPromotion")

# We need to declare it before the Promotion model references it
from sqlalchemy import Table, MetaData

metadata = Base.metadata

product_promotion = Table(
    "_ProductToPromotion",
    metadata,
    Column("A", String, ForeignKey("promotions.id"), primary_key=True),
    Column("B", String, ForeignKey("products.id"), primary_key=True),
)


class Product(Base):
    __tablename__ = "products"

    id = Column(String, primary_key=True)
    name = Column(String, nullable=False)
    slug = Column(String, unique=True, nullable=False)
    description = Column(String, nullable=False)
    shortDesc = Column(String, nullable=True)
    sku = Column(String, unique=True, nullable=False)
    price = Column(Float, nullable=False)
    comparePrice = Column(Float, nullable=True)
    costPrice = Column(Float, nullable=True)
    images = Column(String, default="[]")
    isActive = Column(Boolean, default=True)
    isFeatured = Column(Boolean, default=False)
    isDigital = Column(Boolean, default=False)
    weight = Column(Float, nullable=True)
    dimensions = Column(String, nullable=True)
    metaTitle = Column(String, nullable=True)
    metaDesc = Column(String, nullable=True)
    tags = Column(String, default="[]")
    rating = Column(Float, default=0)
    reviewCount = Column(Integer, default=0)
    viewCount = Column(Integer, default=0)
    salesCount = Column(Integer, default=0)
    createdAt = Column(Integer, nullable=True)
    updatedAt = Column(Integer, nullable=True)

    sellerId = Column(String, ForeignKey("sellers.id"), nullable=False)
    categoryId = Column(String, ForeignKey("categories.id"), nullable=False)
    subCategoryId = Column(String, ForeignKey("sub_categories.id"), nullable=True)
    brandId = Column(String, ForeignKey("brands.id"), nullable=True)

    seller = relationship("Seller", back_populates="products")
    category = relationship("Category", back_populates="products")
    subCategory = relationship("SubCategory", back_populates="products")
    brand = relationship("Brand", back_populates="products")
    variants = relationship("ProductVariant", back_populates="product", cascade="all, delete-orphan")
    inventory = relationship("Inventory", back_populates="product", cascade="all, delete-orphan")
    order_items = relationship("OrderItem", back_populates="product")
    reviews = relationship("Review", back_populates="product")
    cart_items = relationship("CartItem", back_populates="product")
    wishlist_items = relationship("WishlistItem", back_populates="product")
    comparisons = relationship("ProductComparison", back_populates="product", cascade="all, delete-orphan")
    promotions = relationship("Promotion", secondary=product_promotion, back_populates="products")


class ProductVariant(Base):
    __tablename__ = "product_variants"

    id = Column(String, primary_key=True)
    productId = Column(String, ForeignKey("products.id", ondelete="CASCADE"), nullable=False)
    sku = Column(String, unique=True, nullable=False)
    name = Column(String, nullable=False)
    price = Column(Float, nullable=False)
    comparePrice = Column(Float, nullable=True)
    attributes = Column(String, default="{}")
    images = Column(String, default="[]")
    isActive = Column(Boolean, default=True)
    createdAt = Column(Integer, nullable=True)
    updatedAt = Column(Integer, nullable=True)

    product = relationship("Product", back_populates="variants")
    inventory = relationship("Inventory", back_populates="variant", uselist=False, cascade="all, delete-orphan")
    cart_items = relationship("CartItem", back_populates="variant")
    order_items = relationship("OrderItem", back_populates="variant")


# ============================================
# INVENTORY
# ============================================

class Inventory(Base):
    __tablename__ = "inventories"

    id = Column(String, primary_key=True)
    productId = Column(String, ForeignKey("products.id", ondelete="CASCADE"), nullable=False)
    variantId = Column(String, ForeignKey("product_variants.id", ondelete="CASCADE"), unique=True, nullable=True)
    quantity = Column(Integer, default=0)
    reserved = Column(Integer, default=0)
    lowStockThreshold = Column(Integer, default=5)
    warehouse = Column(String, default="main")
    updatedAt = Column(Integer, nullable=True)

    product = relationship("Product", back_populates="inventory")
    variant = relationship("ProductVariant", back_populates="inventory")


# ============================================
# CART
# ============================================

class Cart(Base):
    __tablename__ = "carts"

    id = Column(String, primary_key=True)
    userId = Column(String, ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)
    createdAt = Column(Integer, nullable=True)
    updatedAt = Column(Integer, nullable=True)

    user = relationship("User", back_populates="carts")
    items = relationship("CartItem", back_populates="cart", cascade="all, delete-orphan")


class CartItem(Base):
    __tablename__ = "cart_items"

    id = Column(String, primary_key=True)
    cartId = Column(String, ForeignKey("carts.id", ondelete="CASCADE"), nullable=False)
    productId = Column(String, ForeignKey("products.id"), nullable=False)
    variantId = Column(String, ForeignKey("product_variants.id"), nullable=True)
    quantity = Column(Integer, default=1)
    createdAt = Column(Integer, nullable=True)
    updatedAt = Column(Integer, nullable=True)

    cart = relationship("Cart", back_populates="items")
    product = relationship("Product", back_populates="cart_items")
    variant = relationship("ProductVariant", back_populates="cart_items")

    __table_args__ = (
        UniqueConstraint("cartId", "productId", "variantId", name="uq_cart_item"),
    )


# ============================================
# ORDERS & PAYMENTS
# ============================================

class Order(Base):
    __tablename__ = "orders"

    id = Column(String, primary_key=True)
    orderNumber = Column(String, unique=True, nullable=False)
    userId = Column(String, ForeignKey("users.id"), nullable=False)
    status = Column(String, default="PENDING")
    subtotal = Column(Float, nullable=False)
    shippingCost = Column(Float, default=0)
    taxAmount = Column(Float, default=0)
    discountAmount = Column(Float, default=0)
    totalAmount = Column(Float, nullable=False)
    commissionTotal = Column(Float, default=0)
    shippingAddress = Column(String, nullable=False)
    billingAddress = Column(String, nullable=True)
    trackingNumber = Column(String, nullable=True)
    notes = Column(String, nullable=True)
    couponId = Column(String, ForeignKey("coupons.id"), nullable=True)
    cancelledAt = Column(Integer, nullable=True)
    deliveredAt = Column(Integer, nullable=True)
    createdAt = Column(Integer, nullable=True)
    updatedAt = Column(Integer, nullable=True)

    user = relationship("User", back_populates="orders")
    items = relationship("OrderItem", back_populates="order", cascade="all, delete-orphan")
    payment = relationship("Payment", back_populates="order", uselist=False, cascade="all, delete-orphan")
    coupon = relationship("Coupon", back_populates="orders")


class OrderItem(Base):
    __tablename__ = "order_items"

    id = Column(String, primary_key=True)
    orderId = Column(String, ForeignKey("orders.id", ondelete="CASCADE"), nullable=False)
    productId = Column(String, ForeignKey("products.id"), nullable=False)
    variantId = Column(String, ForeignKey("product_variants.id"), nullable=True)
    sellerId = Column(String, ForeignKey("sellers.id"), nullable=False)
    productName = Column(String, nullable=False)
    variantName = Column(String, nullable=True)
    sku = Column(String, nullable=False)
    quantity = Column(Integer, nullable=False)
    unitPrice = Column(Float, nullable=False)
    totalPrice = Column(Float, nullable=False)
    commission = Column(Float, default=0)
    status = Column(String, default="PENDING")
    createdAt = Column(Integer, nullable=True)

    order = relationship("Order", back_populates="items")
    product = relationship("Product", back_populates="order_items")
    variant = relationship("ProductVariant", back_populates="order_items")
    seller = relationship("Seller", back_populates="order_items")


class Payment(Base):
    __tablename__ = "payments"

    id = Column(String, primary_key=True)
    orderId = Column(String, ForeignKey("orders.id"), unique=True, nullable=False)
    amount = Column(Float, nullable=False)
    currency = Column(String, default="USD")
    status = Column(String, default="PENDING")
    method = Column(String, default="STRIPE")
    stripePaymentId = Column(String, nullable=True)
    stripeSessionId = Column(String, nullable=True)
    payment_metadata = Column("metadata", String, nullable=True)
    paidAt = Column(Integer, nullable=True)
    refundedAt = Column(Integer, nullable=True)
    createdAt = Column(Integer, nullable=True)
    updatedAt = Column(Integer, nullable=True)

    order = relationship("Order", back_populates="payment")


class Transaction(Base):
    __tablename__ = "transactions"

    id = Column(String, primary_key=True)
    type = Column(String, nullable=False)
    amount = Column(Float, nullable=False)
    currency = Column(String, default="USD")
    status = Column(String, default="COMPLETED")
    orderId = Column(String, nullable=True)
    sellerId = Column(String, nullable=True)
    userId = Column(String, nullable=True)
    description = Column(String, nullable=True)
    transaction_metadata = Column("metadata", String, nullable=True)
    createdAt = Column(Integer, nullable=True)


# ============================================
# REVIEWS
# ============================================

class Review(Base):
    __tablename__ = "reviews"

    id = Column(String, primary_key=True)
    productId = Column(String, ForeignKey("products.id"), nullable=False)
    userId = Column(String, ForeignKey("users.id"), nullable=False)
    rating = Column(Integer, nullable=False)
    title = Column(String, nullable=True)
    comment = Column(String, nullable=True)
    images = Column(String, default="[]")
    isVerified = Column(Boolean, default=False)
    helpfulYes = Column(Integer, default=0)
    helpfulNo = Column(Integer, default=0)
    createdAt = Column(Integer, nullable=True)
    updatedAt = Column(Integer, nullable=True)

    product = relationship("Product", back_populates="reviews")
    user = relationship("User", back_populates="reviews")

    __table_args__ = (
        UniqueConstraint("productId", "userId", name="uq_review_product_user"),
    )


# ============================================
# ADDRESSES
# ============================================

class Address(Base):
    __tablename__ = "addresses"

    id = Column(String, primary_key=True)
    userId = Column(String, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    label = Column(String, nullable=True)
    firstName = Column(String, nullable=False)
    lastName = Column(String, nullable=False)
    phone = Column(String, nullable=True)
    street = Column(String, nullable=False)
    city = Column(String, nullable=False)
    state = Column(String, nullable=True)
    zipCode = Column(String, nullable=False)
    country = Column(String, default="France")
    isDefault = Column(Boolean, default=False)
    createdAt = Column(Integer, nullable=True)
    updatedAt = Column(Integer, nullable=True)

    user = relationship("User", back_populates="addresses")


# ============================================
# WISHLIST
# ============================================

class Wishlist(Base):
    __tablename__ = "wishlists"

    id = Column(String, primary_key=True)
    userId = Column(String, ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)
    createdAt = Column(Integer, nullable=True)
    updatedAt = Column(Integer, nullable=True)

    user = relationship("User", back_populates="wishlist")
    items = relationship("WishlistItem", back_populates="wishlist", cascade="all, delete-orphan")


class WishlistItem(Base):
    __tablename__ = "wishlist_items"

    id = Column(String, primary_key=True)
    wishlistId = Column(String, ForeignKey("wishlists.id", ondelete="CASCADE"), nullable=False)
    productId = Column(String, ForeignKey("products.id"), nullable=False)
    createdAt = Column(Integer, nullable=True)

    wishlist = relationship("Wishlist", back_populates="items")
    product = relationship("Product", back_populates="wishlist_items")

    __table_args__ = (
        UniqueConstraint("wishlistId", "productId", name="uq_wishlist_item"),
    )


# ============================================
# PRODUCT COMPARISON
# ============================================

class ProductComparison(Base):
    __tablename__ = "product_comparisons"

    id = Column(String, primary_key=True)
    userId = Column(String, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    productId = Column(String, ForeignKey("products.id"), nullable=False)
    createdAt = Column(Integer, nullable=True)

    user = relationship("User", back_populates="comparisons")
    product = relationship("Product", back_populates="comparisons")

    __table_args__ = (
        UniqueConstraint("userId", "productId", name="uq_product_comparison"),
    )


# ============================================
# PROMOTIONS & COUPONS
# ============================================

class Promotion(Base):
    __tablename__ = "promotions"

    id = Column(String, primary_key=True)
    name = Column(String, nullable=False)
    description = Column(String, nullable=True)
    type = Column(String, nullable=False)
    value = Column(Float, nullable=False)
    minPurchase = Column(Float, default=0)
    maxDiscount = Column(Float, nullable=True)
    startDate = Column(Integer, nullable=False)
    endDate = Column(Integer, nullable=False)
    isActive = Column(Boolean, default=True)
    scope = Column(String, default="GLOBAL")
    createdAt = Column(Integer, nullable=True)
    updatedAt = Column(Integer, nullable=True)

    sellerId = Column(String, ForeignKey("sellers.id"), nullable=True)
    categoryId = Column(String, ForeignKey("categories.id"), nullable=True)

    seller = relationship("Seller", back_populates="promotions")
    category_rel = relationship("Category", back_populates="promotions")
    products = relationship("Product", secondary=product_promotion, back_populates="promotions")


class Coupon(Base):
    __tablename__ = "coupons"

    id = Column(String, primary_key=True)
    code = Column(String, unique=True, nullable=False)
    description = Column(String, nullable=True)
    type = Column(String, nullable=False)
    value = Column(Float, nullable=False)
    minPurchase = Column(Float, default=0)
    maxDiscount = Column(Float, nullable=True)
    maxUses = Column(Integer, nullable=True)
    usedCount = Column(Integer, default=0)
    startDate = Column(Integer, nullable=False)
    endDate = Column(Integer, nullable=False)
    isActive = Column(Boolean, default=True)
    scope = Column(String, default="GLOBAL")
    createdAt = Column(Integer, nullable=True)
    updatedAt = Column(Integer, nullable=True)

    sellerId = Column(String, ForeignKey("sellers.id"), nullable=True)

    seller = relationship("Seller", back_populates="coupons")
    orders = relationship("Order", back_populates="coupon")


# ============================================
# SHIPPING
# ============================================

class ShippingMethod(Base):
    __tablename__ = "shipping_methods"

    id = Column(String, primary_key=True)
    name = Column(String, nullable=False)
    description = Column(String, nullable=True)
    price = Column(Float, nullable=False)
    estimatedDays = Column(String, nullable=False)
    isActive = Column(Boolean, default=True)
    createdAt = Column(Integer, nullable=True)
    updatedAt = Column(Integer, nullable=True)


# ============================================
# NOTIFICATIONS
# ============================================

class Notification(Base):
    __tablename__ = "notifications"

    id = Column(String, primary_key=True)
    userId = Column(String, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    title = Column(String, nullable=False)
    message = Column(String, nullable=False)
    type = Column(String, default="INFO")
    isRead = Column(Boolean, default=False)
    link = Column(String, nullable=True)
    createdAt = Column(Integer, nullable=True)

    user = relationship("User", back_populates="notifications")


# ============================================
# SUPPORT
# ============================================

class SupportTicket(Base):
    __tablename__ = "support_tickets"

    id = Column(String, primary_key=True)
    userId = Column(String, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    subject = Column(String, nullable=False)
    description = Column(String, nullable=False)
    status = Column(String, default="OPEN")
    priority = Column(String, default="MEDIUM")
    category = Column(String, nullable=True)
    createdAt = Column(Integer, nullable=True)
    updatedAt = Column(Integer, nullable=True)

    user = relationship("User", back_populates="support_tickets")
    messages = relationship("SupportMessage", back_populates="ticket", cascade="all, delete-orphan")


class SupportMessage(Base):
    __tablename__ = "support_messages"

    id = Column(String, primary_key=True)
    ticketId = Column(String, ForeignKey("support_tickets.id", ondelete="CASCADE"), nullable=False)
    senderId = Column(String, nullable=False)
    message = Column(String, nullable=False)
    isStaff = Column(Boolean, default=False)
    createdAt = Column(Integer, nullable=True)

    ticket = relationship("SupportTicket", back_populates="messages")


# ============================================
# ACTIVITY LOG
# ============================================

class ActivityLog(Base):
    __tablename__ = "activity_logs"

    id = Column(String, primary_key=True)
    userId = Column(String, ForeignKey("users.id"), nullable=True)
    action = Column(String, nullable=False)
    entity = Column(String, nullable=False)
    entityId = Column(String, nullable=True)
    log_metadata = Column("metadata", String, nullable=True)
    ipAddress = Column(String, nullable=True)
    createdAt = Column(Integer, nullable=True)

    user = relationship("User", back_populates="activity_logs")
