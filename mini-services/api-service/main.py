"""
FastAPI main application for the Marketplace Multi-Vendor API.
Mirrors all Next.js API routes from /home/z/my-project/src/app/api/
"""

import uuid
import json
import math
import time
from datetime import datetime
from typing import Optional

from fastapi import FastAPI, Request, Response, Depends, Query, HTTPException, APIRouter
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import func, desc, asc, or_, and_, not_

from database import (
    get_db, SessionLocal,
    User, Account, Session as SessionModel, VerificationToken,
    Seller, Category, SubCategory, Brand,
    Product, ProductVariant, Inventory,
    Cart, CartItem,
    Order, OrderItem, Payment, Transaction,
    Review, Address, Wishlist, WishlistItem,
    ProductComparison, Promotion, Coupon, ShippingMethod,
    Notification, SupportTicket, SupportMessage, ActivityLog,
    product_promotion,
)
from auth_utils import (
    get_auth_user_from_request, hash_password, verify_password,
    require_auth, require_role,
)
from sqlalchemy.orm import Session as DBSession


# ============================================
# APP SETUP
# ============================================

app = FastAPI(title="Marketplace API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:3001",
        "http://127.0.0.1:3001",
        "https://localhost:3000",
        "https://127.0.0.1:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

router = APIRouter()


# ============================================
# HELPER FUNCTIONS
# ============================================

def gen_id() -> str:
    """Generate a unique ID (similar to cuid)."""
    return str(uuid.uuid4())


def model_to_dict(obj, exclude=None):
    """Convert a SQLAlchemy model instance to a dict, handling datetime serialization."""
    if obj is None:
        return None
    result = {}
    for c in obj.__table__.columns:
        val = getattr(obj, c.name, None)
        if exclude and c.name in exclude:
            continue
        if isinstance(val, datetime):
            val = val.isoformat()
        elif isinstance(val, int) and c.name.endswith(('At', 'ate')) and val and val > 1000000000000:
            # Prisma stores timestamps in milliseconds
            val = datetime.utcfromtimestamp(val / 1000).isoformat()
        elif isinstance(val, int) and c.name.endswith(('At', 'ate')) and val and val > 1000000000:
            # Seconds timestamp
            val = datetime.utcfromtimestamp(val).isoformat()
        result[c.name] = val
    return result


def success_response(data=None, status_code=200):
    """Return a success response in the standard format."""
    return JSONResponse(content={"success": True, "data": data}, status_code=status_code)


def error_response(error: str, status_code: int = 400):
    """Return an error response in the standard format."""
    return JSONResponse(content={"success": False, "error": error}, status_code=status_code)


def get_db_session():
    """Get a database session for dependency injection."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def create_notification(db: DBSession, user_id: str, title: str, message: str, ntype: str = "INFO", link: str = None):
    """Create a notification for a user."""
    notif = Notification(
        id=gen_id(),
        userId=user_id,
        title=title,
        message=message,
        type=ntype,
        link=link,
    )
    db.add(notif)
    db.commit()
    return notif


def notify_admins(db: DBSession, title: str, message: str, ntype: str = "INFO", link: str = None):
    """Create notifications for all admin users."""
    admins = db.query(User).filter(User.role == "ADMIN", User.isActive == True).all()
    for admin in admins:
        create_notification(db, admin.id, title, message, ntype, link)


def slugify(text: str) -> str:
    """Convert text to a URL-friendly slug."""
    import re
    return re.sub(r'[^a-z0-9]+', '-', text.lower()).strip('-')


# ============================================
# AUTH ROUTES
# ============================================

@router.post("/auth/login")
async def auth_login(request: Request, db: DBSession = Depends(get_db_session)):
    try:
        body = await request.json()
        email = body.get("email")
        password = body.get("password")

        if not email or not password:
            return error_response("Email and password are required", 400)

        user = db.query(User).filter(User.email == email).first()
        if not user or not user.password:
            return error_response("Invalid email or password", 401)

        if not verify_password(password, user.password):
            return error_response("Invalid email or password", 401)

        if not user.isActive:
            return error_response("Account is deactivated", 403)

        # Clean up old sessions
        db.query(SessionModel).filter(SessionModel.userId == user.id).delete()
        db.commit()

        session_token = str(uuid.uuid4())
        expires = int((time.time() + 7 * 24 * 60 * 60) * 1000)

        session = SessionModel(
            id=gen_id(),
            sessionToken=session_token,
            userId=user.id,
            expires=expires,
        )
        db.add(session)
        db.commit()

        response = JSONResponse(content={
            "success": True,
            "data": {
                "user": {
                    "id": user.id,
                    "email": user.email,
                    "name": user.name,
                    "role": user.role,
                    "image": user.image,
                    "isActive": user.isActive,
                },
                "token": session_token,
            },
        })
        response.set_cookie(
            key="auth-token",
            value=session_token,
            httponly=True,
            max_age=60 * 60 * 24 * 7,
            path="/",
            samesite="lax",
        )
        return response
    except Exception as e:
        return error_response("Internal server error", 500)


@router.post("/auth/register")
async def auth_register(request: Request, db: DBSession = Depends(get_db_session)):
    try:
        body = await request.json()
        email = body.get("email")
        name = body.get("name")
        password = body.get("password")
        role = body.get("role")

        if not email or not name or not password:
            return error_response("Email, name, and password are required", 400)

        if len(password) < 6:
            return error_response("Password must be at least 6 characters", 400)

        existing = db.query(User).filter(User.email == email).first()
        if existing:
            return error_response("Email already registered", 400)

        user_role = "SELLER" if role == "SELLER" else "CLIENT"
        hashed_pw = hash_password(password)

        user = User(
            id=gen_id(),
            email=email,
            name=name,
            password=hashed_pw,
            role=user_role,
        )
        db.add(user)
        db.commit()
        db.refresh(user)

        session_token = str(uuid.uuid4())
        expires = int((time.time() + 7 * 24 * 60 * 60) * 1000)

        session = SessionModel(
            id=gen_id(),
            sessionToken=session_token,
            userId=user.id,
            expires=expires,
        )
        db.add(session)

        # Create wishlist and cart
        try:
            wishlist = Wishlist(id=gen_id(), userId=user.id)
            db.add(wishlist)
        except Exception:
            pass
        try:
            cart = Cart(id=gen_id(), userId=user.id)
            db.add(cart)
        except Exception:
            pass

        db.commit()

        response = JSONResponse(content={
            "success": True,
            "data": {
                "user": {
                    "id": user.id,
                    "email": user.email,
                    "name": user.name,
                    "role": user.role,
                    "image": user.image,
                    "isActive": user.isActive,
                },
                "token": session_token,
            },
        })
        response.set_cookie(
            key="auth-token",
            value=session_token,
            httponly=True,
            max_age=60 * 60 * 24 * 7,
            path="/",
            samesite="lax",
        )
        return response
    except Exception as e:
        return error_response("Internal server error", 500)


@router.get("/auth/me")
async def auth_me(request: Request, db: DBSession = Depends(get_db_session)):
    try:
        user = get_auth_user_from_request(request, db)
        if not user:
            return error_response("Not authenticated", 401)

        return success_response({
            "id": user["id"],
            "email": user["email"],
            "name": user["name"],
            "role": user["role"],
            "image": user["image"],
            "isActive": user["isActive"],
        })
    except Exception:
        return error_response("Internal server error", 500)


@router.post("/auth/logout")
async def auth_logout(request: Request, db: DBSession = Depends(get_db_session)):
    try:
        user = get_auth_user_from_request(request, db)
        if user:
            db.query(SessionModel).filter(SessionModel.userId == user["id"]).delete()
            db.commit()

        response = JSONResponse(content={
            "success": True,
            "data": {"message": "Logged out successfully"},
        })
        response.set_cookie(
            key="auth-token",
            value="",
            httponly=True,
            max_age=0,
            path="/",
        )
        return response
    except Exception:
        return error_response("Internal server error", 500)


# ============================================
# PRODUCTS ROUTES
# ============================================

@router.get("/products")
async def products_list(
    request: Request,
    category: Optional[str] = None,
    search: Optional[str] = None,
    minPrice: Optional[float] = None,
    maxPrice: Optional[float] = None,
    sort: str = "createdAt",
    order: str = "desc",
    page: int = 1,
    limit: int = 12,
    db: DBSession = Depends(get_db_session),
):
    try:
        query = db.query(Product).filter(Product.isActive == True)

        if category:
            cat_sub = db.query(Category.id).filter(Category.slug == category).subquery()
            query = query.filter(Product.categoryId.in_(cat_sub))

        if search:
            search_filter = or_(
                Product.name.contains(search),
                Product.description.contains(search),
                Product.tags.contains(search),
            )
            query = query.filter(search_filter)

        if minPrice is not None:
            query = query.filter(Product.price >= minPrice)
        if maxPrice is not None:
            query = query.filter(Product.price <= maxPrice)

        # Sorting
        sort_col = sort if sort in ["price", "name", "createdAt", "salesCount", "rating"] else "createdAt"
        sort_model = getattr(Product, sort_col, Product.createdAt)
        if order == "asc":
            query = query.order_by(asc(sort_model))
        else:
            query = query.order_by(desc(sort_model))

        total = query.count()
        skip = (page - 1) * limit
        products = query.offset(skip).limit(limit).all()

        result = []
        for p in products:
            p_dict = model_to_dict(p)
            # Seller info
            seller = db.query(Seller).filter(Seller.id == p.sellerId).first()
            p_dict["seller"] = {
                "id": seller.id, "shopName": seller.shopName,
                "shopLogo": seller.shopLogo, "rating": seller.rating,
            } if seller else None
            # Category info
            cat = db.query(Category).filter(Category.id == p.categoryId).first()
            p_dict["category"] = {"id": cat.id, "name": cat.name, "slug": cat.slug} if cat else None
            # SubCategory info
            subcat = db.query(SubCategory).filter(SubCategory.id == p.subCategoryId).first() if p.subCategoryId else None
            p_dict["subCategory"] = {"id": subcat.id, "name": subcat.name, "slug": subcat.slug} if subcat else None
            # Brand info
            brand = db.query(Brand).filter(Brand.id == p.brandId).first() if p.brandId else None
            p_dict["brand"] = {"id": brand.id, "name": brand.name, "slug": brand.slug} if brand else None
            # Variants
            variants = db.query(ProductVariant).filter(ProductVariant.productId == p.id, ProductVariant.isActive == True).all()
            p_dict["variants"] = [model_to_dict(v) for v in variants]
            # Reviews (just ratings)
            reviews = db.query(Review).filter(Review.productId == p.id).all()
            p_dict["reviews"] = [{"rating": r.rating} for r in reviews]
            result.append(p_dict)

        return success_response({
            "products": result,
            "pagination": {
                "page": page,
                "limit": limit,
                "total": total,
                "totalPages": math.ceil(total / limit) if limit > 0 else 0,
            },
        })
    except Exception as e:
        return error_response("Internal server error", 500)


@router.get("/products/featured")
async def products_featured(db: DBSession = Depends(get_db_session)):
    try:
        products = db.query(Product).filter(
            Product.isActive == True, Product.isFeatured == True
        ).order_by(desc(Product.salesCount)).limit(12).all()

        result = []
        for p in products:
            p_dict = model_to_dict(p)
            seller = db.query(Seller).filter(Seller.id == p.sellerId).first()
            p_dict["seller"] = {
                "id": seller.id, "shopName": seller.shopName,
                "shopLogo": seller.shopLogo, "rating": seller.rating,
            } if seller else None
            cat = db.query(Category).filter(Category.id == p.categoryId).first()
            p_dict["category"] = {"id": cat.id, "name": cat.name, "slug": cat.slug} if cat else None
            variants = db.query(ProductVariant).filter(ProductVariant.productId == p.id, ProductVariant.isActive == True).all()
            p_dict["variants"] = [model_to_dict(v) for v in variants]
            reviews = db.query(Review).filter(Review.productId == p.id).all()
            p_dict["reviews"] = [{"rating": r.rating} for r in reviews]
            result.append(p_dict)

        return success_response(result)
    except Exception:
        return error_response("Internal server error", 500)


@router.get("/products/search")
async def products_search(
    q: Optional[str] = None,
    limit: int = 20,
    db: DBSession = Depends(get_db_session),
):
    try:
        if not q:
            return error_response("Search query is required", 400)

        products = db.query(Product).filter(
            Product.isActive == True,
            or_(
                Product.name.contains(q),
                Product.description.contains(q),
                Product.tags.contains(q),
                Product.sku.contains(q),
            ),
        ).limit(limit).all()

        result = []
        for p in products:
            p_dict = model_to_dict(p)
            seller = db.query(Seller).filter(Seller.id == p.sellerId).first()
            p_dict["seller"] = {
                "id": seller.id, "shopName": seller.shopName, "shopLogo": seller.shopLogo,
            } if seller else None
            cat = db.query(Category).filter(Category.id == p.categoryId).first()
            p_dict["category"] = {"id": cat.id, "name": cat.name, "slug": cat.slug} if cat else None
            variants = db.query(ProductVariant).filter(ProductVariant.productId == p.id, ProductVariant.isActive == True).all()
            p_dict["variants"] = [model_to_dict(v) for v in variants]
            reviews = db.query(Review).filter(Review.productId == p.id).all()
            p_dict["reviews"] = [{"rating": r.rating} for r in reviews]
            result.append(p_dict)

        return success_response(result)
    except Exception:
        return error_response("Internal server error", 500)


@router.get("/products/{product_id}")
async def product_detail(product_id: str, db: DBSession = Depends(get_db_session)):
    try:
        product = db.query(Product).filter(Product.id == product_id).first()
        if not product:
            return error_response("Product not found", 404)

        # Increment view count
        product.viewCount = (product.viewCount or 0) + 1
        db.commit()

        p_dict = model_to_dict(product)
        # Seller info
        seller = db.query(Seller).filter(Seller.id == product.sellerId).first()
        p_dict["seller"] = {
            "id": seller.id, "shopName": seller.shopName, "shopLogo": seller.shopLogo,
            "shopDescription": seller.shopDescription, "rating": seller.rating,
            "totalSales": seller.totalSales, "isApproved": seller.isApproved,
        } if seller else None
        # Category
        cat = db.query(Category).filter(Category.id == product.categoryId).first()
        p_dict["category"] = {"id": cat.id, "name": cat.name, "slug": cat.slug} if cat else None
        # SubCategory
        subcat = db.query(SubCategory).filter(SubCategory.id == product.subCategoryId).first() if product.subCategoryId else None
        p_dict["subCategory"] = {"id": subcat.id, "name": subcat.name, "slug": subcat.slug} if subcat else None
        # Brand
        brand = db.query(Brand).filter(Brand.id == product.brandId).first() if product.brandId else None
        p_dict["brand"] = {"id": brand.id, "name": brand.name, "slug": brand.slug} if brand else None
        # Variants with inventory
        variants = db.query(ProductVariant).filter(ProductVariant.productId == product.id, ProductVariant.isActive == True).all()
        v_list = []
        for v in variants:
            v_dict = model_to_dict(v)
            inv = db.query(Inventory).filter(Inventory.variantId == v.id).first()
            v_dict["inventory"] = model_to_dict(inv) if inv else None
            v_list.append(v_dict)
        p_dict["variants"] = v_list
        # Inventory
        inventories = db.query(Inventory).filter(Inventory.productId == product.id).all()
        p_dict["inventory"] = [model_to_dict(i) for i in inventories]
        # Reviews with user info
        reviews = db.query(Review).filter(Review.productId == product.id).order_by(desc(Review.createdAt)).all()
        r_list = []
        for r in reviews:
            r_dict = model_to_dict(r)
            r_user = db.query(User).filter(User.id == r.userId).first()
            r_dict["user"] = {"id": r_user.id, "name": r_user.name, "image": r_user.image} if r_user else None
            r_list.append(r_dict)
        p_dict["reviews"] = r_list

        return success_response(p_dict)
    except Exception:
        return error_response("Internal server error", 500)


# ============================================
# CATEGORIES ROUTES
# ============================================

@router.get("/categories")
async def categories_list(db: DBSession = Depends(get_db_session)):
    try:
        categories = db.query(Category).filter(
            Category.isActive == True, Category.parentId == None
        ).order_by(asc(Category.sortOrder)).all()

        result = []
        for c in categories:
            c_dict = model_to_dict(c)
            # Children (self-referential)
            children = db.query(Category).filter(
                Category.parentId == c.id, Category.isActive == True
            ).order_by(asc(Category.sortOrder)).all()
            c_dict["children"] = [model_to_dict(ch) for ch in children]
            # SubCategories
            subs = db.query(SubCategory).filter(
                SubCategory.categoryId == c.id, SubCategory.isActive == True
            ).order_by(asc(SubCategory.sortOrder)).all()
            c_dict["subCategories"] = [model_to_dict(s) for s in subs]
            # Product count
            prod_count = db.query(Product).filter(
                Product.categoryId == c.id, Product.isActive == True
            ).count()
            c_dict["_count"] = {"products": prod_count}
            result.append(c_dict)

        return success_response(result)
    except Exception:
        return error_response("Internal server error", 500)


@router.get("/categories/{cat_id}")
async def category_detail(cat_id: str, db: DBSession = Depends(get_db_session)):
    try:
        # Try by ID first, then by slug
        category = db.query(Category).filter(Category.id == cat_id).first()
        if not category:
            category = db.query(Category).filter(Category.slug == cat_id, Category.isActive == True).first()

        if not category:
            return error_response("Category not found", 404)

        c_dict = model_to_dict(category)
        # Children
        children = db.query(Category).filter(
            Category.parentId == category.id, Category.isActive == True
        ).order_by(asc(Category.sortOrder)).all()
        c_dict["children"] = [model_to_dict(ch) for ch in children]
        # SubCategories
        subs = db.query(SubCategory).filter(
            SubCategory.categoryId == category.id, SubCategory.isActive == True
        ).order_by(asc(SubCategory.sortOrder)).all()
        c_dict["subCategories"] = [model_to_dict(s) for s in subs]
        # Products
        products = db.query(Product).filter(
            Product.categoryId == category.id, Product.isActive == True
        ).limit(20).all()
        p_list = []
        for p in products:
            p_dict = model_to_dict(p)
            seller = db.query(Seller).filter(Seller.id == p.sellerId).first()
            p_dict["seller"] = {"id": seller.id, "shopName": seller.shopName, "shopLogo": seller.shopLogo} if seller else None
            variants = db.query(ProductVariant).filter(ProductVariant.productId == p.id, ProductVariant.isActive == True).all()
            p_dict["variants"] = [model_to_dict(v) for v in variants]
            reviews = db.query(Review).filter(Review.productId == p.id).all()
            p_dict["reviews"] = [{"rating": r.rating} for r in reviews]
            p_list.append(p_dict)
        c_dict["products"] = p_list

        return success_response(c_dict)
    except Exception:
        return error_response("Internal server error", 500)


# ============================================
# CART ROUTES
# ============================================

@router.get("/cart")
async def cart_get(request: Request, db: DBSession = Depends(get_db_session)):
    try:
        user = get_auth_user_from_request(request, db)
        if not user:
            return error_response("Unauthorized", 401)

        cart = db.query(Cart).filter(Cart.userId == user["id"]).first()
        if not cart:
            return success_response({"id": None, "items": []})

        cart_dict = model_to_dict(cart)
        items = db.query(CartItem).filter(CartItem.cartId == cart.id).order_by(desc(CartItem.createdAt)).all()
        items_list = []
        for item in items:
            item_dict = model_to_dict(item)
            # Product
            product = db.query(Product).filter(Product.id == item.productId).first()
            if product:
                seller = db.query(Seller).filter(Seller.id == product.sellerId).first()
                item_dict["product"] = {
                    "id": product.id, "name": product.name, "slug": product.slug,
                    "price": product.price, "comparePrice": product.comparePrice,
                    "images": product.images, "isActive": product.isActive,
                    "seller": {"id": seller.id, "shopName": seller.shopName} if seller else None,
                }
            else:
                item_dict["product"] = None
            # Variant
            if item.variantId:
                variant = db.query(ProductVariant).filter(ProductVariant.id == item.variantId).first()
                item_dict["variant"] = {
                    "id": variant.id, "name": variant.name, "price": variant.price,
                    "comparePrice": variant.comparePrice, "images": variant.images,
                    "attributes": variant.attributes, "isActive": variant.isActive,
                } if variant else None
            else:
                item_dict["variant"] = None
            items_list.append(item_dict)

        cart_dict["items"] = items_list
        return success_response(cart_dict)
    except Exception:
        return error_response("Internal server error", 500)


@router.post("/cart/add")
async def cart_add(request: Request, db: DBSession = Depends(get_db_session)):
    try:
        user = get_auth_user_from_request(request, db)
        if not user:
            return error_response("Unauthorized", 401)

        body = await request.json()
        product_id = body.get("productId")
        variant_id = body.get("variantId")
        quantity = body.get("quantity", 1)

        if not product_id:
            return error_response("Product ID is required", 400)

        product = db.query(Product).filter(Product.id == product_id).first()
        if not product or not product.isActive:
            return error_response("Product not found or inactive", 404)

        # Get or create cart
        cart = db.query(Cart).filter(Cart.userId == user["id"]).first()
        if not cart:
            cart = Cart(id=gen_id(), userId=user["id"])
            db.add(cart)
            db.commit()
            db.refresh(cart)

        # Check existing item
        existing = db.query(CartItem).filter(
            CartItem.cartId == cart.id,
            CartItem.productId == product_id,
            CartItem.variantId == (variant_id or None),
        ).first()

        if existing:
            existing.quantity += quantity
        else:
            new_item = CartItem(
                id=gen_id(),
                cartId=cart.id,
                productId=product_id,
                variantId=variant_id or None,
                quantity=quantity,
            )
            db.add(new_item)

        db.commit()

        # Return updated cart
        updated_cart = db.query(Cart).filter(Cart.id == cart.id).first()
        cart_dict = model_to_dict(updated_cart)
        items = db.query(CartItem).filter(CartItem.cartId == cart.id).all()
        items_list = []
        for item in items:
            item_dict = model_to_dict(item)
            p = db.query(Product).filter(Product.id == item.productId).first()
            item_dict["product"] = {
                "id": p.id, "name": p.name, "slug": p.slug,
                "price": p.price, "images": p.images, "isActive": p.isActive,
            } if p else None
            if item.variantId:
                v = db.query(ProductVariant).filter(ProductVariant.id == item.variantId).first()
                item_dict["variant"] = {
                    "id": v.id, "name": v.name, "price": v.price,
                    "images": v.images, "attributes": v.attributes, "isActive": v.isActive,
                } if v else None
            else:
                item_dict["variant"] = None
            items_list.append(item_dict)
        cart_dict["items"] = items_list

        return success_response(cart_dict)
    except Exception:
        return error_response("Internal server error", 500)


@router.put("/cart/update")
async def cart_update(request: Request, db: DBSession = Depends(get_db_session)):
    try:
        user = get_auth_user_from_request(request, db)
        if not user:
            return error_response("Unauthorized", 401)

        body = await request.json()
        cart_item_id = body.get("cartItemId")
        quantity = body.get("quantity")

        if not cart_item_id or quantity is None:
            return error_response("Cart item ID and quantity are required", 400)

        if quantity < 1:
            db.query(CartItem).filter(CartItem.id == cart_item_id).delete()
            db.commit()
            return success_response({"message": "Item removed from cart"})

        cart_item = db.query(CartItem).filter(CartItem.id == cart_item_id).first()
        if not cart_item:
            return error_response("Cart item not found", 404)

        cart = db.query(Cart).filter(Cart.id == cart_item.cartId).first()
        if not cart or cart.userId != user["id"]:
            return error_response("Cart item not found", 404)

        cart_item.quantity = quantity
        db.commit()

        # Return updated cart
        updated_cart = db.query(Cart).filter(Cart.id == cart.id).first()
        cart_dict = model_to_dict(updated_cart)
        items = db.query(CartItem).filter(CartItem.cartId == cart.id).all()
        items_list = []
        for item in items:
            item_dict = model_to_dict(item)
            p = db.query(Product).filter(Product.id == item.productId).first()
            item_dict["product"] = {
                "id": p.id, "name": p.name, "slug": p.slug,
                "price": p.price, "images": p.images,
            } if p else None
            if item.variantId:
                v = db.query(ProductVariant).filter(ProductVariant.id == item.variantId).first()
                item_dict["variant"] = {
                    "id": v.id, "name": v.name, "price": v.price,
                    "images": v.images, "attributes": v.attributes,
                } if v else None
            else:
                item_dict["variant"] = None
            items_list.append(item_dict)
        cart_dict["items"] = items_list

        return success_response(cart_dict)
    except Exception:
        return error_response("Internal server error", 500)


@router.delete("/cart/remove")
async def cart_remove(request: Request, db: DBSession = Depends(get_db_session)):
    try:
        user = get_auth_user_from_request(request, db)
        if not user:
            return error_response("Unauthorized", 401)

        # Try body first, then query params
        cart_item_id = None
        try:
            body = await request.json()
            cart_item_id = body.get("cartItemId")
        except Exception:
            pass

        if not cart_item_id:
            cart_item_id = request.query_params.get("cartItemId")

        if not cart_item_id:
            return error_response("Cart item ID is required", 400)

        cart_item = db.query(CartItem).filter(CartItem.id == cart_item_id).first()
        if not cart_item:
            return error_response("Cart item not found", 404)

        cart = db.query(Cart).filter(Cart.id == cart_item.cartId).first()
        if not cart or cart.userId != user["id"]:
            return error_response("Cart item not found", 404)

        db.delete(cart_item)
        db.commit()

        return success_response({"message": "Item removed from cart"})
    except Exception:
        return error_response("Internal server error", 500)


# ============================================
# ORDERS ROUTES
# ============================================

@router.get("/orders")
async def orders_list(request: Request, db: DBSession = Depends(get_db_session)):
    try:
        user = get_auth_user_from_request(request, db)
        if not user:
            return error_response("Unauthorized", 401)

        orders = db.query(Order).filter(Order.userId == user["id"]).order_by(desc(Order.createdAt)).all()
        result = []
        for o in orders:
            o_dict = model_to_dict(o)
            items = db.query(OrderItem).filter(OrderItem.orderId == o.id).all()
            items_list = []
            for item in items:
                item_dict = model_to_dict(item)
                p = db.query(Product).filter(Product.id == item.productId).first()
                item_dict["product"] = {"id": p.id, "name": p.name, "slug": p.slug, "images": p.images} if p else None
                v = db.query(ProductVariant).filter(ProductVariant.id == item.variantId).first() if item.variantId else None
                item_dict["variant"] = {"id": v.id, "name": v.name, "attributes": v.attributes} if v else None
                s = db.query(Seller).filter(Seller.id == item.sellerId).first()
                item_dict["seller"] = {"id": s.id, "shopName": s.shopName, "shopLogo": s.shopLogo} if s else None
                items_list.append(item_dict)
            o_dict["items"] = items_list
            payment = db.query(Payment).filter(Payment.orderId == o.id).first()
            o_dict["payment"] = {"id": payment.id, "status": payment.status, "method": payment.method} if payment else None
            coupon = db.query(Coupon).filter(Coupon.id == o.couponId).first() if o.couponId else None
            o_dict["coupon"] = {"id": coupon.id, "code": coupon.code, "type": coupon.type, "value": coupon.value} if coupon else None
            result.append(o_dict)

        return success_response(result)
    except Exception:
        return error_response("Internal server error", 500)


@router.post("/orders")
async def order_create(request: Request, db: DBSession = Depends(get_db_session)):
    try:
        user = get_auth_user_from_request(request, db)
        if not user:
            return error_response("Unauthorized", 401)

        body = await request.json()
        shipping_address_id = body.get("shippingAddressId")
        shipping_method_id = body.get("shippingMethodId")
        coupon_code = body.get("couponCode")
        payment_method = body.get("paymentMethod")
        mobile_number = body.get("mobileNumber")

        if not shipping_address_id:
            return error_response("Shipping address is required", 400)

        # Get cart
        cart = db.query(Cart).filter(Cart.userId == user["id"]).first()
        if not cart:
            return error_response("Cart is empty", 400)

        cart_items = db.query(CartItem).filter(CartItem.cartId == cart.id).all()
        if not cart_items:
            return error_response("Cart is empty", 400)

        # Get shipping address
        address = db.query(Address).filter(Address.id == shipping_address_id).first()
        if not address or address.userId != user["id"]:
            return error_response("Invalid shipping address", 400)

        # Get shipping method
        shipping_cost = 0
        if shipping_method_id:
            sm = db.query(ShippingMethod).filter(ShippingMethod.id == shipping_method_id).first()
            if sm:
                shipping_cost = sm.price

        # Calculate subtotal
        subtotal = 0
        order_items_data = []
        for item in cart_items:
            product = db.query(Product).filter(Product.id == item.productId).first()
            if not product:
                continue
            seller = db.query(Seller).filter(Seller.id == product.sellerId).first()

            variant = None
            if item.variantId:
                variant = db.query(ProductVariant).filter(ProductVariant.id == item.variantId).first()

            price = variant.price if variant else product.price
            total_price = price * item.quantity
            subtotal += total_price

            order_items_data.append({
                "productId": item.productId,
                "variantId": item.variantId,
                "sellerId": product.sellerId,
                "productName": product.name,
                "variantName": variant.name if variant else None,
                "sku": variant.sku if variant else product.sku,
                "quantity": item.quantity,
                "unitPrice": price,
                "totalPrice": total_price,
                "commission": total_price * (seller.commission / 100) if seller else 0,
                "status": "PENDING",
            })

        # Check coupon
        discount_amount = 0
        coupon_id = None
        if coupon_code:
            coupon = db.query(Coupon).filter(Coupon.code == coupon_code).first()
            if coupon and coupon.isActive and coupon.startDate <= int(time.time() * 1000) and coupon.endDate >= int(time.time() * 1000):
                if not coupon.maxUses or coupon.usedCount < coupon.maxUses:
                    if subtotal >= coupon.minPurchase:
                        coupon_id = coupon.id
                        if coupon.type == "PERCENTAGE":
                            discount_amount = subtotal * (coupon.value / 100)
                            if coupon.maxDiscount:
                                discount_amount = min(discount_amount, coupon.maxDiscount)
                        elif coupon.type == "FIXED_AMOUNT":
                            discount_amount = coupon.value
                        coupon.usedCount += 1

        tax_rate = 0.2
        tax_amount = (subtotal - discount_amount) * tax_rate
        total_amount = subtotal - discount_amount + shipping_cost + tax_amount
        commission_total = sum(item["commission"] for item in order_items_data)

        order_number = f"ORD-{int(time.time() * 1000)}-{uuid.uuid4().hex[:5].upper()}"

        shipping_address = json.dumps({
            "firstName": address.firstName,
            "lastName": address.lastName,
            "phone": address.phone,
            "street": address.street,
            "city": address.city,
            "state": address.state,
            "zipCode": address.zipCode,
            "country": address.country,
        })

        order = Order(
            id=gen_id(),
            orderNumber=order_number,
            userId=user["id"],
            status="PENDING",
            subtotal=subtotal,
            shippingCost=shipping_cost,
            taxAmount=round(tax_amount * 100) / 100,
            discountAmount=round(discount_amount * 100) / 100,
            totalAmount=round(total_amount * 100) / 100,
            commissionTotal=round(commission_total * 100) / 100,
            shippingAddress=shipping_address,
            couponId=coupon_id,
        )
        db.add(order)
        db.commit()
        db.refresh(order)

        # Create order items
        for item_data in order_items_data:
            oi = OrderItem(id=gen_id(), orderId=order.id, **item_data)
            db.add(oi)

        # Create payment
        payment_method_value = "MVOLA" if payment_method == "mvola" else "ORANGE_MONEY" if payment_method == "orange" else "STRIPE"
        payment_metadata = json.dumps({"mobileNumber": mobile_number}) if mobile_number else None
        payment = Payment(
            id=gen_id(),
            orderId=order.id,
            amount=order.totalAmount,
            status="PENDING" if payment_method == "card" else "PROCESSING",
            method=payment_method_value,
            metadata=payment_metadata,
        )
        db.add(payment)

        # Clear cart
        db.query(CartItem).filter(CartItem.cartId == cart.id).delete()

        # Create notification for client
        payment_method_name = "MVola" if payment_method == "mvola" else "Orange Money" if payment_method == "orange" else "Carte bancaire"
        if payment_method != "card":
            create_notification(
                db, user["id"],
                "Commande en attente de paiement",
                f"Votre commande {order_number} a été passée avec succès. Veuillez effectuer le paiement via {payment_method_name} au numéro +261 38 75 164 80. Montant : {int(order.totalAmount):,} Ar".replace(",", " "),
                "WARNING",
                f"/orders/{order.id}",
            )
        else:
            create_notification(
                db, user["id"],
                "Commande confirmée",
                f"Votre commande {order_number} a été passée avec succès. Total : {int(order.totalAmount):,} Ar".replace(",", " "),
                "SUCCESS",
                f"/orders/{order.id}",
            )

        # Update seller total sales and notify
        seller_ids = list(set(item["sellerId"] for item in order_items_data))
        for sid in seller_ids:
            seller = db.query(Seller).filter(Seller.id == sid).first()
            if seller:
                seller.totalSales += 1
                create_notification(
                    db, seller.userId,
                    "Nouvelle commande reçue",
                    f"Vous avez reçu une nouvelle commande {order_number}. Veuillez la traiter dès que possible.",
                    "ORDER",
                    "/seller/orders",
                )

        db.commit()

        # Refresh and return
        db.refresh(order)
        order_dict = model_to_dict(order)
        order_dict["items"] = [model_to_dict(oi) for oi in db.query(OrderItem).filter(OrderItem.orderId == order.id).all()]

        return success_response(order_dict)
    except Exception as e:
        return error_response("Internal server error", 500)


@router.get("/orders/{order_id}")
async def order_detail(order_id: str, request: Request, db: DBSession = Depends(get_db_session)):
    try:
        user = get_auth_user_from_request(request, db)
        if not user:
            return error_response("Unauthorized", 401)

        order = db.query(Order).filter(Order.id == order_id).first()
        if not order:
            return error_response("Order not found", 404)

        if order.userId != user["id"] and user["role"] != "ADMIN":
            return error_response("Forbidden", 403)

        o_dict = model_to_dict(order)
        items = db.query(OrderItem).filter(OrderItem.orderId == order.id).all()
        items_list = []
        for item in items:
            item_dict = model_to_dict(item)
            p = db.query(Product).filter(Product.id == item.productId).first()
            item_dict["product"] = {"id": p.id, "name": p.name, "slug": p.slug, "images": p.images} if p else None
            v = db.query(ProductVariant).filter(ProductVariant.id == item.variantId).first() if item.variantId else None
            item_dict["variant"] = {"id": v.id, "name": v.name, "attributes": v.attributes, "images": v.images} if v else None
            s = db.query(Seller).filter(Seller.id == item.sellerId).first()
            item_dict["seller"] = {"id": s.id, "shopName": s.shopName, "shopLogo": s.shopLogo} if s else None
            items_list.append(item_dict)
        o_dict["items"] = items_list

        payment = db.query(Payment).filter(Payment.orderId == order.id).first()
        o_dict["payment"] = model_to_dict(payment) if payment else None
        coupon = db.query(Coupon).filter(Coupon.id == order.couponId).first() if order.couponId else None
        o_dict["coupon"] = {"id": coupon.id, "code": coupon.code, "type": coupon.type, "value": coupon.value} if coupon else None

        return success_response(o_dict)
    except Exception:
        return error_response("Internal server error", 500)


@router.put("/orders/{order_id}/status")
async def order_status_update(order_id: str, request: Request, db: DBSession = Depends(get_db_session)):
    try:
        user = get_auth_user_from_request(request, db)
        if not user:
            return error_response("Unauthorized", 401)

        if user["role"] not in ("ADMIN", "SELLER"):
            return error_response("Forbidden", 403)

        body = await request.json()
        status = body.get("status")

        valid_statuses = ["PENDING", "CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED", "REFUNDED"]
        if not status or status not in valid_statuses:
            return error_response("Invalid status", 400)

        order = db.query(Order).filter(Order.id == order_id).first()
        if not order:
            return error_response("Order not found", 404)

        order.status = status
        if status == "DELIVERED":
            order.deliveredAt = int(time.time() * 1000)
        if status == "CANCELLED":
            order.cancelledAt = int(time.time() * 1000)

        db.commit()

        # Notification
        status_messages = {
            "PENDING": "Votre commande est en attente de traitement.",
            "CONFIRMED": "Votre commande a été confirmée par le vendeur.",
            "PROCESSING": "Votre commande est en cours de préparation.",
            "SHIPPED": "Votre commande a été expédiée ! Vous la recevrez bientôt.",
            "DELIVERED": "Votre commande a été livrée avec succès !",
            "CANCELLED": "Votre commande a été annulée.",
            "REFUNDED": "Un remboursement a été effectué pour votre commande.",
        }
        ntype = "SUCCESS" if status == "DELIVERED" else "WARNING" if status == "CANCELLED" else "ORDER"
        create_notification(
            db, order.userId,
            f"Commande {order.orderNumber} - {status}",
            status_messages.get(status, f"Le statut de votre commande {order.orderNumber} a été mis à jour : {status}."),
            ntype,
            f"/orders/{order.id}",
        )

        # Update payment
        if status == "DELIVERED":
            payments = db.query(Payment).filter(Payment.orderId == order.id).all()
            for p in payments:
                p.status = "COMPLETED"
                p.paidAt = int(time.time() * 1000)
        if status == "CANCELLED":
            payments = db.query(Payment).filter(Payment.orderId == order.id).all()
            for p in payments:
                p.status = "REFUNDED"
                p.refundedAt = int(time.time() * 1000)

        db.commit()

        return success_response(model_to_dict(order))
    except Exception:
        return error_response("Internal server error", 500)


# ============================================
# NOTIFICATIONS ROUTES
# ============================================

@router.get("/notifications")
async def notifications_list(request: Request, db: DBSession = Depends(get_db_session)):
    try:
        user = get_auth_user_from_request(request, db)
        if not user:
            return error_response("Unauthorized", 401)

        notifications = db.query(Notification).filter(
            Notification.userId == user["id"]
        ).order_by(desc(Notification.createdAt)).limit(50).all()

        unread_count = sum(1 for n in notifications if not n.isRead)

        return success_response({
            "notifications": [model_to_dict(n) for n in notifications],
            "unreadCount": unread_count,
        })
    except Exception:
        return error_response("Internal server error", 500)


@router.put("/notifications/{notif_id}/read")
async def notification_read(notif_id: str, request: Request, db: DBSession = Depends(get_db_session)):
    try:
        user = get_auth_user_from_request(request, db)
        if not user:
            return error_response("Unauthorized", 401)

        notif = db.query(Notification).filter(Notification.id == notif_id).first()
        if not notif or notif.userId != user["id"]:
            return error_response("Notification not found", 404)

        notif.isRead = True
        db.commit()

        return success_response(model_to_dict(notif))
    except Exception:
        return error_response("Internal server error", 500)


@router.put("/notifications/read-all")
async def notifications_read_all(request: Request, db: DBSession = Depends(get_db_session)):
    try:
        user = get_auth_user_from_request(request, db)
        if not user:
            return error_response("Unauthorized", 401)

        db.query(Notification).filter(
            Notification.userId == user["id"], Notification.isRead == False
        ).update({"isRead": True})
        db.commit()

        return success_response({"message": "All notifications marked as read"})
    except Exception:
        return error_response("Internal server error", 500)


# ============================================
# WISHLIST ROUTES
# ============================================

@router.get("/wishlist")
async def wishlist_get(request: Request, db: DBSession = Depends(get_db_session)):
    try:
        user = get_auth_user_from_request(request, db)
        if not user:
            return error_response("Unauthorized", 401)

        wishlist = db.query(Wishlist).filter(Wishlist.userId == user["id"]).first()
        if not wishlist:
            return success_response({"id": None, "items": []})

        w_dict = model_to_dict(wishlist)
        items = db.query(WishlistItem).filter(WishlistItem.wishlistId == wishlist.id).order_by(desc(WishlistItem.createdAt)).all()
        items_list = []
        for item in items:
            item_dict = model_to_dict(item)
            p = db.query(Product).filter(Product.id == item.productId).first()
            if p:
                seller = db.query(Seller).filter(Seller.id == p.sellerId).first()
                cat = db.query(Category).filter(Category.id == p.categoryId).first()
                variants = db.query(ProductVariant).filter(ProductVariant.productId == p.id, ProductVariant.isActive == True).all()
                reviews = db.query(Review).filter(Review.productId == p.id).all()
                item_dict["product"] = {
                    **model_to_dict(p),
                    "seller": {"id": seller.id, "shopName": seller.shopName} if seller else None,
                    "category": {"id": cat.id, "name": cat.name, "slug": cat.slug} if cat else None,
                    "variants": [model_to_dict(v) for v in variants],
                    "reviews": [{"rating": r.rating} for r in reviews],
                }
            else:
                item_dict["product"] = None
            items_list.append(item_dict)

        w_dict["items"] = items_list
        return success_response(w_dict)
    except Exception:
        return error_response("Internal server error", 500)


@router.post("/wishlist/add")
async def wishlist_add(request: Request, db: DBSession = Depends(get_db_session)):
    try:
        user = get_auth_user_from_request(request, db)
        if not user:
            return error_response("Unauthorized", 401)

        body = await request.json()
        product_id = body.get("productId")

        if not product_id:
            return error_response("Product ID is required", 400)

        product = db.query(Product).filter(Product.id == product_id).first()
        if not product:
            return error_response("Product not found", 404)

        wishlist = db.query(Wishlist).filter(Wishlist.userId == user["id"]).first()
        if not wishlist:
            wishlist = Wishlist(id=gen_id(), userId=user["id"])
            db.add(wishlist)
            db.commit()
            db.refresh(wishlist)

        existing = db.query(WishlistItem).filter(
            WishlistItem.wishlistId == wishlist.id, WishlistItem.productId == product_id
        ).first()
        if existing:
            return error_response("Product already in wishlist", 400)

        new_item = WishlistItem(id=gen_id(), wishlistId=wishlist.id, productId=product_id)
        db.add(new_item)
        db.commit()

        # Return updated wishlist
        updated = db.query(Wishlist).filter(Wishlist.id == wishlist.id).first()
        w_dict = model_to_dict(updated)
        items = db.query(WishlistItem).filter(WishlistItem.wishlistId == wishlist.id).all()
        items_list = []
        for item in items:
            item_dict = model_to_dict(item)
            p = db.query(Product).filter(Product.id == item.productId).first()
            item_dict["product"] = {"id": p.id, "name": p.name, "slug": p.slug, "price": p.price, "images": p.images} if p else None
            items_list.append(item_dict)
        w_dict["items"] = items_list

        return success_response(w_dict)
    except Exception:
        return error_response("Internal server error", 500)


@router.delete("/wishlist/remove")
async def wishlist_remove(request: Request, db: DBSession = Depends(get_db_session)):
    try:
        user = get_auth_user_from_request(request, db)
        if not user:
            return error_response("Unauthorized", 401)

        product_id = request.query_params.get("productId")
        if not product_id:
            return error_response("Product ID is required", 400)

        wishlist = db.query(Wishlist).filter(Wishlist.userId == user["id"]).first()
        if not wishlist:
            return error_response("Wishlist not found", 404)

        db.query(WishlistItem).filter(
            WishlistItem.wishlistId == wishlist.id, WishlistItem.productId == product_id
        ).delete()
        db.commit()

        # Return updated wishlist
        updated = db.query(Wishlist).filter(Wishlist.id == wishlist.id).first()
        w_dict = model_to_dict(updated)
        items = db.query(WishlistItem).filter(WishlistItem.wishlistId == wishlist.id).all()
        items_list = []
        for item in items:
            item_dict = model_to_dict(item)
            p = db.query(Product).filter(Product.id == item.productId).first()
            item_dict["product"] = {"id": p.id, "name": p.name, "slug": p.slug, "price": p.price, "images": p.images} if p else None
            items_list.append(item_dict)
        w_dict["items"] = items_list

        return success_response(w_dict)
    except Exception:
        return error_response("Internal server error", 500)


# ============================================
# ADDRESSES ROUTES
# ============================================

@router.get("/addresses")
async def addresses_list(request: Request, db: DBSession = Depends(get_db_session)):
    try:
        user = get_auth_user_from_request(request, db)
        if not user:
            return error_response("Unauthorized", 401)

        addresses = db.query(Address).filter(Address.userId == user["id"]).order_by(desc(Address.isDefault)).all()
        return success_response([model_to_dict(a) for a in addresses])
    except Exception:
        return error_response("Internal server error", 500)


@router.post("/addresses")
async def address_create(request: Request, db: DBSession = Depends(get_db_session)):
    try:
        user = get_auth_user_from_request(request, db)
        if not user:
            return error_response("Unauthorized", 401)

        body = await request.json()
        first_name = body.get("firstName")
        last_name = body.get("lastName")
        street = body.get("street")
        city = body.get("city")
        zip_code = body.get("zipCode")
        is_default = body.get("isDefault", False)

        if not first_name or not last_name or not street or not city or not zip_code:
            return error_response("First name, last name, street, city, and zip code are required", 400)

        if is_default:
            db.query(Address).filter(Address.userId == user["id"], Address.isDefault == True).update({"isDefault": False})

        address = Address(
            id=gen_id(),
            userId=user["id"],
            label=body.get("label"),
            firstName=first_name,
            lastName=last_name,
            phone=body.get("phone"),
            street=street,
            city=city,
            state=body.get("state"),
            zipCode=zip_code,
            country=body.get("country", "France"),
            isDefault=is_default,
        )
        db.add(address)
        db.commit()

        return success_response(model_to_dict(address))
    except Exception:
        return error_response("Internal server error", 500)


@router.put("/addresses/{address_id}")
async def address_update(address_id: str, request: Request, db: DBSession = Depends(get_db_session)):
    try:
        user = get_auth_user_from_request(request, db)
        if not user:
            return error_response("Unauthorized", 401)

        address = db.query(Address).filter(Address.id == address_id).first()
        if not address or address.userId != user["id"]:
            return error_response("Address not found", 404)

        body = await request.json()
        is_default = body.get("isDefault")

        if is_default:
            db.query(Address).filter(Address.userId == user["id"], Address.isDefault == True).update({"isDefault": False})

        for field in ["label", "firstName", "lastName", "phone", "street", "city", "state", "zipCode", "country", "isDefault"]:
            if field in body:
                setattr(address, field, body[field] if body[field] is not None else getattr(address, field))

        db.commit()
        return success_response(model_to_dict(address))
    except Exception:
        return error_response("Internal server error", 500)


@router.delete("/addresses/{address_id}")
async def address_delete(address_id: str, request: Request, db: DBSession = Depends(get_db_session)):
    try:
        user = get_auth_user_from_request(request, db)
        if not user:
            return error_response("Unauthorized", 401)

        address = db.query(Address).filter(Address.id == address_id).first()
        if not address or address.userId != user["id"]:
            return error_response("Address not found", 404)

        db.delete(address)
        db.commit()

        return success_response({"message": "Address deleted successfully"})
    except Exception:
        return error_response("Internal server error", 500)


# ============================================
# REVIEWS ROUTES
# ============================================

@router.get("/reviews")
async def reviews_list(
    productId: Optional[str] = None,
    db: DBSession = Depends(get_db_session),
):
    try:
        if not productId:
            return error_response("Product ID is required", 400)

        reviews = db.query(Review).filter(Review.productId == productId).order_by(desc(Review.createdAt)).all()
        r_list = []
        for r in reviews:
            r_dict = model_to_dict(r)
            r_user = db.query(User).filter(User.id == r.userId).first()
            r_dict["user"] = {"id": r_user.id, "name": r_user.name, "image": r_user.image} if r_user else None
            r_list.append(r_dict)

        avg_rating = sum(r.rating for r in reviews) / len(reviews) if reviews else 0
        distribution = {i: sum(1 for r in reviews if r.rating == i) for i in range(1, 6)}

        return success_response({
            "reviews": r_list,
            "stats": {
                "total": len(reviews),
                "averageRating": round(avg_rating, 1),
                "distribution": distribution,
            },
        })
    except Exception:
        return error_response("Internal server error", 500)


@router.post("/reviews")
async def review_create(request: Request, db: DBSession = Depends(get_db_session)):
    try:
        user = get_auth_user_from_request(request, db)
        if not user:
            return error_response("Unauthorized", 401)

        body = await request.json()
        product_id = body.get("productId")
        rating = body.get("rating")
        title = body.get("title")
        comment = body.get("comment")

        if not product_id or rating is None:
            return error_response("Product ID and rating are required", 400)

        if rating < 1 or rating > 5:
            return error_response("Rating must be between 1 and 5", 400)

        product = db.query(Product).filter(Product.id == product_id).first()
        if not product:
            return error_response("Product not found", 404)

        existing = db.query(Review).filter(Review.productId == product_id, Review.userId == user["id"]).first()
        if existing:
            return error_response("You have already reviewed this product", 400)

        review = Review(
            id=gen_id(),
            productId=product_id,
            userId=user["id"],
            rating=rating,
            title=title,
            comment=comment,
        )
        db.add(review)
        db.commit()

        # Update product rating
        all_reviews = db.query(Review).filter(Review.productId == product_id).all()
        avg_rating = sum(r.rating for r in all_reviews) / len(all_reviews)
        product.rating = round(avg_rating, 1)
        product.reviewCount = len(all_reviews)
        db.commit()

        # Return with user
        review_dict = model_to_dict(review)
        review_dict["user"] = {"id": user["id"], "name": user["name"], "image": user.get("image")}

        return success_response(review_dict)
    except Exception:
        return error_response("Internal server error", 500)


# ============================================
# SELLER ROUTES
# ============================================

@router.post("/seller/register")
async def seller_register(request: Request, db: DBSession = Depends(get_db_session)):
    try:
        user = get_auth_user_from_request(request, db)
        if not user:
            return error_response("Unauthorized", 401)

        existing = db.query(Seller).filter(Seller.userId == user["id"]).first()
        if existing:
            return error_response("Already registered as seller", 400)

        body = await request.json()
        shop_name = body.get("shopName")
        shop_description = body.get("shopDescription")

        if not shop_name:
            return error_response("Shop name is required", 400)

        shop_slug = slugify(shop_name)
        existing_slug = db.query(Seller).filter(Seller.shopSlug == shop_slug).first()
        if existing_slug:
            return error_response("Shop name already taken", 400)

        seller = Seller(
            id=gen_id(),
            userId=user["id"],
            shopName=shop_name,
            shopSlug=shop_slug,
            shopDescription=shop_description,
            isApproved=False,
        )
        db.add(seller)

        # Update user role
        db_user = db.query(User).filter(User.id == user["id"]).first()
        if db_user:
            db_user.role = "SELLER"

        db.commit()

        # Notify admins
        admins = db.query(User).filter(User.role == "ADMIN").all()
        for admin in admins:
            create_notification(db, admin.id, "New Seller Registration",
                             f"{user['name']} has registered as a seller: {shop_name}", "INFO")

        db.commit()

        return success_response(model_to_dict(seller))
    except Exception:
        return error_response("Internal server error", 500)


@router.get("/seller/products")
async def seller_products(request: Request, db: DBSession = Depends(get_db_session)):
    try:
        user = get_auth_user_from_request(request, db)
        if not user:
            return error_response("Unauthorized", 401)

        seller = db.query(Seller).filter(Seller.userId == user["id"]).first()
        if not seller:
            return error_response("Seller profile not found", 404)

        products = db.query(Product).filter(Product.sellerId == seller.id).order_by(desc(Product.createdAt)).all()
        p_list = []
        for p in products:
            p_dict = model_to_dict(p)
            cat = db.query(Category).filter(Category.id == p.categoryId).first()
            p_dict["category"] = {"id": cat.id, "name": cat.name, "slug": cat.slug} if cat else None
            variants = db.query(ProductVariant).filter(ProductVariant.productId == p.id, ProductVariant.isActive == True).all()
            p_dict["variants"] = [model_to_dict(v) for v in variants]
            inventories = db.query(Inventory).filter(Inventory.productId == p.id).all()
            p_dict["inventory"] = [{"id": i.id, "quantity": i.quantity, "reserved": i.reserved} for i in inventories]
            reviews = db.query(Review).filter(Review.productId == p.id).all()
            p_dict["reviews"] = [{"rating": r.rating} for r in reviews]
            order_item_count = db.query(OrderItem).filter(OrderItem.productId == p.id).count()
            p_dict["_count"] = {"orderItems": order_item_count}
            p_list.append(p_dict)

        return success_response({"seller": model_to_dict(seller), "products": p_list})
    except Exception:
        return error_response("Internal server error", 500)


@router.post("/seller/products")
async def seller_product_create(request: Request, db: DBSession = Depends(get_db_session)):
    try:
        user = get_auth_user_from_request(request, db)
        if not user:
            return error_response("Unauthorized", 401)

        if user["role"] not in ("SELLER", "ADMIN"):
            return error_response("Forbidden - Seller role required", 403)

        seller = db.query(Seller).filter(Seller.userId == user["id"]).first()
        if not seller or not seller.isApproved:
            return error_response("Seller profile not found or not approved", 403)

        body = await request.json()
        name = body.get("name")
        description = body.get("description")
        price = body.get("price")
        category_id = body.get("categoryId")

        if not name or not description or not price or not category_id:
            return error_response("Name, description, price, and category are required", 400)

        slug = slugify(name) + "-" + str(int(time.time() * 1000))
        sku = body.get("sku") or f"SKU-{int(time.time() * 1000)}-{uuid.uuid4().hex[:5].upper()}"

        product = Product(
            id=gen_id(),
            name=name,
            slug=slug,
            description=description,
            shortDesc=body.get("shortDesc"),
            sku=sku,
            price=float(price),
            comparePrice=float(body["comparePrice"]) if body.get("comparePrice") else None,
            images=json.dumps(body.get("images", [])),
            tags=json.dumps(body.get("tags", [])),
            isFeatured=body.get("isFeatured", False),
            isDigital=body.get("isDigital", False),
            weight=float(body["weight"]) if body.get("weight") else None,
            dimensions=json.dumps(body["dimensions"]) if body.get("dimensions") else None,
            sellerId=seller.id,
            categoryId=category_id,
            subCategoryId=body.get("subCategoryId"),
            brandId=body.get("brandId"),
        )
        db.add(product)
        db.commit()
        db.refresh(product)

        # Create inventory
        inventory = Inventory(id=gen_id(), productId=product.id, quantity=0)
        db.add(inventory)
        db.commit()

        # Notify admins
        notify_admins(db, "Nouveau produit ajouté",
                     f"{seller.shopName} a ajouté un nouveau produit : \"{name}\"", "INFO", "/admin/products")

        # Return full product
        full = db.query(Product).filter(Product.id == product.id).first()
        p_dict = model_to_dict(full)
        cat = db.query(Category).filter(Category.id == full.categoryId).first()
        p_dict["category"] = model_to_dict(cat) if cat else None
        subcat = db.query(SubCategory).filter(SubCategory.id == full.subCategoryId).first() if full.subCategoryId else None
        p_dict["subCategory"] = model_to_dict(subcat) if subcat else None
        brand = db.query(Brand).filter(Brand.id == full.brandId).first() if full.brandId else None
        p_dict["brand"] = model_to_dict(brand) if brand else None
        variants = db.query(ProductVariant).filter(ProductVariant.productId == full.id).all()
        p_dict["variants"] = [model_to_dict(v) for v in variants]
        inventories = db.query(Inventory).filter(Inventory.productId == full.id).all()
        p_dict["inventory"] = [model_to_dict(i) for i in inventories]

        return success_response(p_dict)
    except Exception:
        return error_response("Internal server error", 500)


@router.put("/seller/products/{product_id}")
async def seller_product_update(product_id: str, request: Request, db: DBSession = Depends(get_db_session)):
    try:
        user = get_auth_user_from_request(request, db)
        if not user:
            return error_response("Unauthorized", 401)

        if user["role"] not in ("SELLER", "ADMIN"):
            return error_response("Forbidden", 403)

        product = db.query(Product).filter(Product.id == product_id).first()
        if not product:
            return error_response("Product not found", 404)

        if user["role"] == "SELLER":
            seller = db.query(Seller).filter(Seller.userId == user["id"]).first()
            if not seller or product.sellerId != seller.id:
                return error_response("You can only edit your own products", 403)

        body = await request.json()
        for field in ["description", "shortDesc", "categoryId", "subCategoryId", "brandId", "metaTitle", "metaDesc"]:
            if field in body:
                setattr(product, field, body[field] if body[field] else (None if field != "description" else body[field]))

        if "name" in body:
            product.name = body["name"]
            product.slug = slugify(body["name"]) + "-" + str(int(time.time() * 1000))
        if "price" in body:
            product.price = float(body["price"])
        if "comparePrice" in body:
            product.comparePrice = float(body["comparePrice"]) if body["comparePrice"] else None
        if "images" in body:
            product.images = json.dumps(body["images"])
        if "tags" in body:
            product.tags = json.dumps(body["tags"])
        if "isActive" in body:
            product.isActive = body["isActive"]
        if "isFeatured" in body:
            product.isFeatured = body["isFeatured"]
        if "isDigital" in body:
            product.isDigital = body["isDigital"]
        if "weight" in body:
            product.weight = float(body["weight"]) if body["weight"] else None
        if "dimensions" in body:
            product.dimensions = json.dumps(body["dimensions"]) if body["dimensions"] else None

        db.commit()

        # Return full product
        p_dict = model_to_dict(product)
        cat = db.query(Category).filter(Category.id == product.categoryId).first()
        p_dict["category"] = model_to_dict(cat) if cat else None
        subcat = db.query(SubCategory).filter(SubCategory.id == product.subCategoryId).first() if product.subCategoryId else None
        p_dict["subCategory"] = model_to_dict(subcat) if subcat else None
        brand = db.query(Brand).filter(Brand.id == product.brandId).first() if product.brandId else None
        p_dict["brand"] = model_to_dict(brand) if brand else None
        variants = db.query(ProductVariant).filter(ProductVariant.productId == product.id).all()
        p_dict["variants"] = [model_to_dict(v) for v in variants]
        inventories = db.query(Inventory).filter(Inventory.productId == product.id).all()
        p_dict["inventory"] = [model_to_dict(i) for i in inventories]

        return success_response(p_dict)
    except Exception:
        return error_response("Internal server error", 500)


@router.get("/seller/dashboard")
async def seller_dashboard(request: Request, db: DBSession = Depends(get_db_session)):
    try:
        user = get_auth_user_from_request(request, db)
        if not user:
            return error_response("Unauthorized", 401)

        if user["role"] not in ("SELLER", "ADMIN"):
            return error_response("Forbidden", 403)

        seller = db.query(Seller).filter(Seller.userId == user["id"]).first()
        if not seller:
            return error_response("Seller profile not found", 404)

        total_products = db.query(Product).filter(Product.sellerId == seller.id).count()
        active_products = db.query(Product).filter(Product.sellerId == seller.id, Product.isActive == True).count()
        total_orders = db.query(OrderItem).filter(OrderItem.sellerId == seller.id).count()
        pending_orders = db.query(OrderItem).filter(OrderItem.sellerId == seller.id, OrderItem.status == "PENDING").count()
        total_revenue_result = db.query(func.sum(OrderItem.totalPrice)).filter(
            OrderItem.sellerId == seller.id, OrderItem.status != "CANCELLED"
        ).scalar() or 0

        # Recent orders
        recent_items = db.query(OrderItem).filter(OrderItem.sellerId == seller.id).order_by(desc(OrderItem.createdAt)).limit(5).all()
        recent_orders = []
        for item in recent_items:
            item_dict = model_to_dict(item)
            order = db.query(Order).filter(Order.id == item.orderId).first()
            if order:
                order_user = db.query(User).filter(User.id == order.userId).first()
                item_dict["order"] = {
                    **model_to_dict(order),
                    "user": {"id": order_user.id, "name": order_user.name} if order_user else None,
                }
            product = db.query(Product).filter(Product.id == item.productId).first()
            item_dict["product"] = {"id": product.id, "name": product.name, "images": product.images} if product else None
            recent_orders.append(item_dict)

        # Top products
        top_results = db.query(
            OrderItem.productId,
            func.sum(OrderItem.quantity).label("totalQuantity"),
            func.sum(OrderItem.totalPrice).label("totalRevenue"),
        ).filter(OrderItem.sellerId == seller.id, OrderItem.status != "CANCELLED").group_by(OrderItem.productId).order_by(desc("totalQuantity")).limit(5).all()

        top_products = []
        for tp in top_results:
            p = db.query(Product).filter(Product.id == tp.productId).first()
            if p:
                top_products.append({
                    "id": p.id, "name": p.name, "images": p.images, "price": p.price,
                    "totalQuantity": tp.totalQuantity, "totalRevenue": tp.totalRevenue,
                })

        return success_response({
            "seller": {
                "id": seller.id, "shopName": seller.shopName,
                "rating": seller.rating, "totalSales": seller.totalSales,
                "isApproved": seller.isApproved,
            },
            "stats": {
                "totalProducts": total_products,
                "activeProducts": active_products,
                "totalOrders": total_orders,
                "pendingOrders": pending_orders,
                "totalRevenue": total_revenue_result,
            },
            "recentOrders": recent_orders,
            "topProducts": top_products,
        })
    except Exception:
        return error_response("Internal server error", 500)


@router.get("/seller/orders")
async def seller_orders(request: Request, db: DBSession = Depends(get_db_session)):
    try:
        user = get_auth_user_from_request(request, db)
        if not user:
            return error_response("Unauthorized", 401)

        if user["role"] not in ("SELLER", "ADMIN"):
            return error_response("Forbidden", 403)

        seller = db.query(Seller).filter(Seller.userId == user["id"]).first()
        if not seller:
            return error_response("Seller profile not found", 404)

        order_items = db.query(OrderItem).filter(OrderItem.sellerId == seller.id).order_by(desc(OrderItem.createdAt)).all()
        result = []
        for item in order_items:
            item_dict = model_to_dict(item)
            order = db.query(Order).filter(Order.id == item.orderId).first()
            if order:
                order_user = db.query(User).filter(User.id == order.userId).first()
                payment = db.query(Payment).filter(Payment.orderId == order.id).first()
                item_dict["order"] = {
                    **model_to_dict(order),
                    "user": {"id": order_user.id, "name": order_user.name, "email": order_user.email} if order_user else None,
                    "payment": {"status": payment.status, "method": payment.method} if payment else None,
                }
            product = db.query(Product).filter(Product.id == item.productId).first()
            item_dict["product"] = {"id": product.id, "name": product.name, "slug": product.slug, "images": product.images} if product else None
            variant = db.query(ProductVariant).filter(ProductVariant.id == item.variantId).first() if item.variantId else None
            item_dict["variant"] = {"id": variant.id, "name": variant.name, "attributes": variant.attributes} if variant else None
            result.append(item_dict)

        return success_response(result)
    except Exception:
        return error_response("Internal server error", 500)


# ============================================
# PROMOTIONS ROUTES
# ============================================

@router.get("/promotions")
async def promotions_list(
    request: Request,
    page: int = 1,
    limit: int = 20,
    scope: Optional[str] = None,
    isActive: Optional[str] = None,
    db: DBSession = Depends(get_db_session),
):
    try:
        user = get_auth_user_from_request(request, db)
        now = int(time.time() * 1000)
        skip = (page - 1) * limit

        if not user:
            # Public: active promotions currently running
            query = db.query(Promotion).filter(
                Promotion.isActive == True,
                Promotion.startDate <= now,
                Promotion.endDate >= now,
            )
            if scope:
                query = query.filter(Promotion.scope == scope)
        elif user["role"] == "ADMIN":
            query = db.query(Promotion)
            if scope:
                query = query.filter(Promotion.scope == scope)
            if isActive is not None:
                query = query.filter(Promotion.isActive == (isActive == "true"))
        elif user["role"] == "SELLER":
            seller = db.query(Seller).filter(Seller.userId == user["id"]).first()
            if not seller:
                return error_response("Seller profile not found", 404)
            query = db.query(Promotion).filter(Promotion.sellerId == seller.id)
            if scope:
                query = query.filter(Promotion.scope == scope)
            if isActive is not None:
                query = query.filter(Promotion.isActive == (isActive == "true"))
        else:
            # Client: same as public
            query = db.query(Promotion).filter(
                Promotion.isActive == True,
                Promotion.startDate <= now,
                Promotion.endDate >= now,
            )
            if scope:
                query = query.filter(Promotion.scope == scope)

        query = query.order_by(desc(Promotion.createdAt))
        total = query.count()
        promotions = query.offset(skip).limit(limit).all()

        result = []
        for p in promotions:
            p_dict = model_to_dict(p)
            s = db.query(Seller).filter(Seller.id == p.sellerId).first() if p.sellerId else None
            p_dict["seller"] = {"id": s.id, "shopName": s.shopName, "shopSlug": s.shopSlug} if s else None
            c = db.query(Category).filter(Category.id == p.categoryId).first() if p.categoryId else None
            p_dict["category"] = {"id": c.id, "name": c.name, "slug": c.slug} if c else None
            # Products in promotion
            promo_products = db.query(Product).join(product_promotion).filter(product_promotion.c.A == p.id).all()
            p_dict["products"] = [{"id": pp.id, "name": pp.name, "slug": pp.slug} for pp in promo_products]
            result.append(p_dict)

        return success_response({
            "promotions": result,
            "pagination": {
                "page": page, "limit": limit,
                "total": total, "totalPages": math.ceil(total / limit) if limit > 0 else 0,
            },
        })
    except Exception:
        return error_response("Internal server error", 500)


@router.get("/promotions/active")
async def promotions_active(
    page: int = 1,
    limit: int = 20,
    scope: Optional[str] = None,
    categoryId: Optional[str] = None,
    sellerId: Optional[str] = None,
    db: DBSession = Depends(get_db_session),
):
    try:
        now = int(time.time() * 1000)
        skip = (page - 1) * limit

        query = db.query(Promotion).filter(
            Promotion.isActive == True,
            Promotion.startDate <= now,
            Promotion.endDate >= now,
        )
        if scope:
            query = query.filter(Promotion.scope == scope)
        if categoryId:
            query = query.filter(Promotion.categoryId == categoryId)
        if sellerId:
            query = query.filter(Promotion.sellerId == sellerId)

        query = query.order_by(desc(Promotion.createdAt))
        total = query.count()
        promotions = query.offset(skip).limit(limit).all()

        result = []
        for p in promotions:
            p_dict = model_to_dict(p)
            s = db.query(Seller).filter(Seller.id == p.sellerId).first() if p.sellerId else None
            p_dict["seller"] = {"id": s.id, "shopName": s.shopName, "shopSlug": s.shopSlug} if s else None
            c = db.query(Category).filter(Category.id == p.categoryId).first() if p.categoryId else None
            p_dict["category"] = {"id": c.id, "name": c.name, "slug": c.slug} if c else None
            promo_products = db.query(Product).join(product_promotion).filter(product_promotion.c.A == p.id).all()
            p_dict["products"] = [{"id": pp.id, "name": pp.name, "slug": pp.slug, "price": pp.price} for pp in promo_products]
            result.append(p_dict)

        return success_response({
            "promotions": result,
            "pagination": {
                "page": page, "limit": limit,
                "total": total, "totalPages": math.ceil(total / limit) if limit > 0 else 0,
            },
        })
    except Exception:
        return error_response("Internal server error", 500)


@router.get("/promotions/{promo_id}")
async def promotion_detail(promo_id: str, request: Request, db: DBSession = Depends(get_db_session)):
    try:
        promotion = db.query(Promotion).filter(Promotion.id == promo_id).first()
        if not promotion:
            return error_response("Promotion not found", 404)

        # If not active, only owner or admin can view
        if not promotion.isActive:
            user = get_auth_user_from_request(request, db)
            if not user:
                return error_response("Promotion not found", 404)
            if user["role"] != "ADMIN":
                seller = db.query(Seller).filter(Seller.userId == user["id"]).first()
                if not seller or promotion.sellerId != seller.id:
                    return error_response("Promotion not found", 404)

        p_dict = model_to_dict(promotion)
        s = db.query(Seller).filter(Seller.id == promotion.sellerId).first() if promotion.sellerId else None
        p_dict["seller"] = {"id": s.id, "shopName": s.shopName, "shopSlug": s.shopSlug} if s else None
        c = db.query(Category).filter(Category.id == promotion.categoryId).first() if promotion.categoryId else None
        p_dict["category"] = {"id": c.id, "name": c.name, "slug": c.slug} if c else None
        promo_products = db.query(Product).join(product_promotion).filter(product_promotion.c.A == promotion.id).all()
        p_dict["products"] = [{"id": pp.id, "name": pp.name, "slug": pp.slug, "price": pp.price} for pp in promo_products]

        return success_response(p_dict)
    except Exception:
        return error_response("Internal server error", 500)


@router.put("/promotions/{promo_id}")
async def promotion_update(promo_id: str, request: Request, db: DBSession = Depends(get_db_session)):
    try:
        user = get_auth_user_from_request(request, db)
        if not user:
            return error_response("Unauthorized", 401)

        if user["role"] not in ("SELLER", "ADMIN"):
            return error_response("Forbidden - Seller or Admin role required", 403)

        promotion = db.query(Promotion).filter(Promotion.id == promo_id).first()
        if not promotion:
            return error_response("Promotion not found", 404)

        if user["role"] == "SELLER":
            seller = db.query(Seller).filter(Seller.userId == user["id"]).first()
            if not seller or promotion.sellerId != seller.id:
                return error_response("You can only update your own promotions", 403)

        body = await request.json()
        for field in ["name", "description", "type", "scope"]:
            if field in body:
                setattr(promotion, field, body[field])
        if "value" in body:
            promotion.value = float(body["value"])
        if "minPurchase" in body:
            promotion.minPurchase = float(body.get("minPurchase", 0))
        if "maxDiscount" in body:
            promotion.maxDiscount = float(body["maxDiscount"]) if body["maxDiscount"] else None
        if "startDate" in body:
            promotion.startDate = datetime.fromisoformat(body["startDate"].replace("Z", "+00:00"))
        if "endDate" in body:
            promotion.endDate = datetime.fromisoformat(body["endDate"].replace("Z", "+00:00"))
        if "isActive" in body:
            promotion.isActive = body["isActive"]
        if "categoryId" in body:
            promotion.categoryId = body["categoryId"] or None

        # Handle product connections
        if "productIds" in body:
            # Remove existing connections
            db.execute(product_promotion.delete().where(product_promotion.c.A == promo_id))
            # Add new ones
            for pid in (body["productIds"] or []):
                db.execute(product_promotion.insert().values(A=promo_id, B=pid))

        db.commit()

        p_dict = model_to_dict(promotion)
        s = db.query(Seller).filter(Seller.id == promotion.sellerId).first() if promotion.sellerId else None
        p_dict["seller"] = {"id": s.id, "shopName": s.shopName, "shopSlug": s.shopSlug} if s else None
        c = db.query(Category).filter(Category.id == promotion.categoryId).first() if promotion.categoryId else None
        p_dict["category"] = {"id": c.id, "name": c.name, "slug": c.slug} if c else None
        promo_products = db.query(Product).join(product_promotion).filter(product_promotion.c.A == promotion.id).all()
        p_dict["products"] = [{"id": pp.id, "name": pp.name, "slug": pp.slug, "price": pp.price} for pp in promo_products]

        return success_response(p_dict)
    except Exception:
        return error_response("Internal server error", 500)


@router.delete("/promotions/{promo_id}")
async def promotion_delete(promo_id: str, request: Request, db: DBSession = Depends(get_db_session)):
    try:
        user = get_auth_user_from_request(request, db)
        if not user:
            return error_response("Unauthorized", 401)

        if user["role"] not in ("SELLER", "ADMIN"):
            return error_response("Forbidden - Seller or Admin role required", 403)

        promotion = db.query(Promotion).filter(Promotion.id == promo_id).first()
        if not promotion:
            return error_response("Promotion not found", 404)

        if user["role"] == "SELLER":
            seller = db.query(Seller).filter(Seller.userId == user["id"]).first()
            if not seller or promotion.sellerId != seller.id:
                return error_response("You can only delete your own promotions", 403)

        # Disconnect products
        db.execute(product_promotion.delete().where(product_promotion.c.A == promo_id))
        db.delete(promotion)
        db.commit()

        return success_response({"id": promo_id, "deleted": True})
    except Exception:
        return error_response("Internal server error", 500)


@router.post("/promotions")
async def promotion_create(request: Request, db: DBSession = Depends(get_db_session)):
    try:
        user = get_auth_user_from_request(request, db)
        if not user:
            return error_response("Unauthorized", 401)

        if user["role"] not in ("SELLER", "ADMIN"):
            return error_response("Forbidden - Seller or Admin role required", 403)

        seller_id = None
        if user["role"] == "SELLER":
            seller = db.query(Seller).filter(Seller.userId == user["id"]).first()
            if not seller or not seller.isApproved:
                return error_response("Seller profile not found or not approved", 403)
            seller_id = seller.id

        body = await request.json()
        name = body.get("name")
        ptype = body.get("type")
        value = body.get("value")
        start_date = body.get("startDate")
        end_date = body.get("endDate")
        scope = body.get("scope")

        if not name or not ptype or value is None or not start_date or not end_date or not scope:
            return error_response("Name, type, value, startDate, endDate, and scope are required", 400)

        valid_types = ["PERCENTAGE", "FIXED_AMOUNT", "FREE_SHIPPING"]
        if ptype not in valid_types:
            return error_response(f"Type must be one of: {', '.join(valid_types)}", 400)

        valid_scopes = ["GLOBAL", "CATEGORY", "PRODUCT", "SELLER"]
        if scope not in valid_scopes:
            return error_response(f"Scope must be one of: {', '.join(valid_scopes)}", 400)

        start_dt = datetime.fromisoformat(start_date.replace("Z", "+00:00"))
        end_dt = datetime.fromisoformat(end_date.replace("Z", "+00:00"))

        if end_dt <= start_dt:
            return error_response("End date must be after start date", 400)

        promotion = Promotion(
            id=gen_id(),
            name=name,
            description=body.get("description"),
            type=ptype,
            value=float(value),
            minPurchase=float(body.get("minPurchase", 0)),
            maxDiscount=float(body["maxDiscount"]) if body.get("maxDiscount") else None,
            startDate=start_dt,
            endDate=end_dt,
            scope=scope,
            isActive=body.get("isActive", True),
            sellerId=seller_id,
            categoryId=body.get("categoryId"),
        )
        db.add(promotion)
        db.commit()
        db.refresh(promotion)

        # Connect products
        product_ids = body.get("productIds", [])
        for pid in product_ids:
            db.execute(product_promotion.insert().values(A=promotion.id, B=pid))
        db.commit()

        # Notify admins
        notify_admins(db, "Nouvelle promotion créée",
                     f"La promotion \"{name}\" a été créée par un vendeur.", "PROMO", "/admin/promotions")

        p_dict = model_to_dict(promotion)
        s = db.query(Seller).filter(Seller.id == promotion.sellerId).first() if promotion.sellerId else None
        p_dict["seller"] = {"id": s.id, "shopName": s.shopName, "shopSlug": s.shopSlug} if s else None
        c = db.query(Category).filter(Category.id == promotion.categoryId).first() if promotion.categoryId else None
        p_dict["category"] = {"id": c.id, "name": c.name, "slug": c.slug} if c else None
        promo_products = db.query(Product).join(product_promotion).filter(product_promotion.c.A == promotion.id).all()
        p_dict["products"] = [{"id": pp.id, "name": pp.name, "slug": pp.slug} for pp in promo_products]

        return success_response(p_dict)
    except Exception:
        return error_response("Internal server error", 500)


# ============================================
# COUPONS ROUTES
# ============================================

@router.post("/coupons/validate")
async def coupon_validate(request: Request, db: DBSession = Depends(get_db_session)):
    try:
        body = await request.json()
        code = body.get("code")
        cart_total = body.get("cartTotal")

        if not code or cart_total is None:
            return error_response("Coupon code and cart total are required", 400)

        coupon = db.query(Coupon).filter(Coupon.code == code).first()
        if not coupon:
            return error_response("Invalid coupon code", 404)

        if not coupon.isActive:
            return error_response("Coupon is no longer active", 400)

        now = int(time.time() * 1000)
        if coupon.startDate > now:
            return error_response("Coupon is not yet active", 400)
        if coupon.endDate < now:
            return error_response("Coupon has expired", 400)

        if coupon.maxUses and coupon.usedCount >= coupon.maxUses:
            return error_response("Coupon has reached maximum uses", 400)

        if cart_total < coupon.minPurchase:
            return error_response(f"Minimum purchase of {coupon.minPurchase} required", 400)

        discount_amount = 0
        if coupon.type == "PERCENTAGE":
            discount_amount = cart_total * (coupon.value / 100)
            if coupon.maxDiscount:
                discount_amount = min(discount_amount, coupon.maxDiscount)
        elif coupon.type == "FIXED_AMOUNT":
            discount_amount = coupon.value
        elif coupon.type == "FREE_SHIPPING":
            discount_amount = 0

        discount_amount = round(discount_amount * 100) / 100

        return success_response({
            "code": coupon.code,
            "type": coupon.type,
            "value": coupon.value,
            "discountAmount": discount_amount,
            "minPurchase": coupon.minPurchase,
            "maxDiscount": coupon.maxDiscount,
            "freeShipping": coupon.type == "FREE_SHIPPING",
        })
    except Exception:
        return error_response("Internal server error", 500)


# ============================================
# SHIPPING ROUTES
# ============================================

@router.get("/shipping/methods")
async def shipping_methods(db: DBSession = Depends(get_db_session)):
    try:
        methods = db.query(ShippingMethod).filter(ShippingMethod.isActive == True).order_by(asc(ShippingMethod.price)).all()
        return success_response([model_to_dict(m) for m in methods])
    except Exception:
        return error_response("Internal server error", 500)


# ============================================
# ADMIN ROUTES
# ============================================

@router.get("/admin/stats")
async def admin_stats(request: Request, db: DBSession = Depends(get_db_session)):
    try:
        user = get_auth_user_from_request(request, db)
        if not user or user["role"] != "ADMIN":
            return error_response("Forbidden - Admin only", 403)

        total_users = db.query(User).count()
        total_sellers = db.query(Seller).count()
        total_products = db.query(Product).filter(Product.isActive == True).count()
        total_orders = db.query(Order).count()
        total_revenue = db.query(func.sum(Order.totalAmount)).filter(Order.status != "CANCELLED").scalar() or 0
        pending_sellers = db.query(Seller).filter(Seller.isApproved == False).count()

        # Recent orders
        recent_orders = db.query(Order).order_by(desc(Order.createdAt)).limit(10).all()
        ro_list = []
        for o in recent_orders:
            o_dict = model_to_dict(o)
            o_user = db.query(User).filter(User.id == o.userId).first()
            o_dict["user"] = {"id": o_user.id, "name": o_user.name, "email": o_user.email} if o_user else None
            items = db.query(OrderItem).filter(OrderItem.orderId == o.id).all()
            o_dict["items"] = [{"id": i.id, "productName": i.productName, "quantity": i.quantity, "totalPrice": i.totalPrice} for i in items]
            ro_list.append(o_dict)

        # Recent users
        recent_users = db.query(User).order_by(desc(User.createdAt)).limit(5).all()
        ru_list = [{"id": u.id, "name": u.name, "email": u.email, "role": u.role, "createdAt": u.createdAt.isoformat() if u.createdAt else None, "isActive": u.isActive} for u in recent_users]

        # Orders by status
        status_counts = db.query(Order.status, func.count(Order.id)).group_by(Order.status).all()
        orders_by_status = {s: c for s, c in status_counts}

        return success_response({
            "totalUsers": total_users,
            "totalSellers": total_sellers,
            "totalProducts": total_products,
            "totalOrders": total_orders,
            "totalRevenue": total_revenue,
            "pendingSellers": pending_sellers,
            "ordersByStatus": orders_by_status,
            "recentOrders": ro_list,
            "recentUsers": ru_list,
        })
    except Exception:
        return error_response("Internal server error", 500)


@router.get("/admin/users")
async def admin_users(
    request: Request,
    role: Optional[str] = None,
    search: Optional[str] = None,
    page: int = 1,
    limit: int = 20,
    db: DBSession = Depends(get_db_session),
):
    try:
        user = get_auth_user_from_request(request, db)
        if not user or user["role"] != "ADMIN":
            return error_response("Forbidden - Admin only", 403)

        query = db.query(User)
        if role:
            query = query.filter(User.role == role)
        if search:
            query = query.filter(or_(User.name.contains(search), User.email.contains(search)))

        total = query.count()
        users = query.order_by(desc(User.createdAt)).offset((page - 1) * limit).limit(limit).all()

        u_list = []
        for u in users:
            u_dict = {
                "id": u.id, "name": u.name, "email": u.email,
                "role": u.role, "image": u.image, "isActive": u.isActive,
                "createdAt": u.createdAt.isoformat() if u.createdAt else None,
            }
            u_dict["_count"] = {
                "orders": db.query(Order).filter(Order.userId == u.id).count(),
                "reviews": db.query(Review).filter(Review.userId == u.id).count(),
                "seller": db.query(Seller).filter(Seller.userId == u.id).count(),
            }
            u_list.append(u_dict)

        return success_response({
            "users": u_list,
            "pagination": {
                "page": page, "limit": limit,
                "total": total, "totalPages": math.ceil(total / limit) if limit > 0 else 0,
            },
        })
    except Exception:
        return error_response("Internal server error", 500)


@router.get("/admin/sellers")
async def admin_sellers(request: Request, db: DBSession = Depends(get_db_session)):
    try:
        user = get_auth_user_from_request(request, db)
        if not user or user["role"] != "ADMIN":
            return error_response("Forbidden - Admin only", 403)

        sellers = db.query(Seller).order_by(desc(Seller.createdAt)).all()
        result = []
        for s in sellers:
            s_dict = model_to_dict(s)
            s_user = db.query(User).filter(User.id == s.userId).first()
            s_dict["user"] = {
                "id": s_user.id, "name": s_user.name, "email": s_user.email,
                "image": s_user.image, "isActive": s_user.isActive,
            } if s_user else None
            s_dict["_count"] = {"products": db.query(Product).filter(Product.sellerId == s.id).count()}
            result.append(s_dict)

        return success_response(result)
    except Exception:
        return error_response("Internal server error", 500)


@router.put("/admin/sellers/{seller_id}/approve")
async def admin_seller_approve(seller_id: str, request: Request, db: DBSession = Depends(get_db_session)):
    try:
        user = get_auth_user_from_request(request, db)
        if not user or user["role"] != "ADMIN":
            return error_response("Forbidden - Admin only", 403)

        body = await request.json()
        approved = body.get("approved")
        if approved is None:
            return error_response("Approved status is required", 400)

        seller = db.query(Seller).filter(Seller.id == seller_id).first()
        if not seller:
            return error_response("Seller not found", 404)

        seller.isApproved = approved

        if not approved:
            s_user = db.query(User).filter(User.id == seller.userId).first()
            if s_user:
                s_user.role = "CLIENT"

        db.commit()

        # Notify seller
        ntype = "SUCCESS" if approved else "WARNING"
        title = "Seller Account Approved" if approved else "Seller Account Rejected"
        message = f"Your shop \"{seller.shopName}\" has been approved! You can now start selling." if approved else f"Your shop \"{seller.shopName}\" application has been rejected."
        create_notification(db, seller.userId, title, message, ntype)

        db.commit()

        return success_response(model_to_dict(seller))
    except Exception:
        return error_response("Internal server error", 500)


@router.get("/admin/orders")
async def admin_orders(
    request: Request,
    status: Optional[str] = None,
    page: int = 1,
    limit: int = 20,
    db: DBSession = Depends(get_db_session),
):
    try:
        user = get_auth_user_from_request(request, db)
        if not user or user["role"] != "ADMIN":
            return error_response("Forbidden - Admin only", 403)

        query = db.query(Order)
        if status:
            query = query.filter(Order.status == status)

        total = query.count()
        orders = query.order_by(desc(Order.createdAt)).offset((page - 1) * limit).limit(limit).all()

        result = []
        for o in orders:
            o_dict = model_to_dict(o)
            o_user = db.query(User).filter(User.id == o.userId).first()
            o_dict["user"] = {"id": o_user.id, "name": o_user.name, "email": o_user.email} if o_user else None
            items = db.query(OrderItem).filter(OrderItem.orderId == o.id).all()
            items_list = []
            for item in items:
                item_dict = model_to_dict(item)
                p = db.query(Product).filter(Product.id == item.productId).first()
                item_dict["product"] = {"id": p.id, "name": p.name} if p else None
                s = db.query(Seller).filter(Seller.id == item.sellerId).first()
                item_dict["seller"] = {"id": s.id, "shopName": s.shopName} if s else None
                items_list.append(item_dict)
            o_dict["items"] = items_list
            payment = db.query(Payment).filter(Payment.orderId == o.id).first()
            o_dict["payment"] = {"status": payment.status, "method": payment.method} if payment else None
            result.append(o_dict)

        return success_response({
            "orders": result,
            "pagination": {
                "page": page, "limit": limit,
                "total": total, "totalPages": math.ceil(total / limit) if limit > 0 else 0,
            },
        })
    except Exception:
        return error_response("Internal server error", 500)


# ============================================
# INCLUDE ROUTER WITH /api PREFIX
# ============================================

app.include_router(router, prefix="/api")


# ============================================
# HEALTH CHECK (root level, no /api prefix)
# ============================================

@app.get("/health")
async def health_check():
    return {"status": "ok", "timestamp": datetime.utcfromtimestamp(time.time()).isoformat()}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
