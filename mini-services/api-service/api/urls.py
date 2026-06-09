"""
API URL configuration.
"""

from django.urls import path
from . import views

urlpatterns = [
    # Health
    path('health', views.health_check),

    # Auth
    path('auth/login', views.auth_login),
    path('auth/register', views.auth_register),
    path('auth/me', views.auth_me),
    path('auth/logout', views.auth_logout),

    # Products (specific paths before parameterized ones)
    path('products/featured', views.products_featured),
    path('products/search', views.products_search),
    path('products/<str:product_id>', views.product_detail),
    path('products', views.products_list),

    # Categories
    path('categories/<str:cat_id>', views.category_detail),
    path('categories', views.categories_list),

    # Cart
    path('cart/add', views.cart_add),
    path('cart/update', views.cart_update),
    path('cart/remove', views.cart_remove),
    path('cart', views.cart_get),

    # Orders
    path('orders/<str:order_id>/status', views.order_update_status),
    path('orders/<str:order_id>', views.order_detail),
    path('orders', views.orders_list),

    # Wishlist
    path('wishlist/add', views.wishlist_add),
    path('wishlist/remove', views.wishlist_remove),
    path('wishlist', views.wishlist_get),

    # Reviews
    path('reviews', views.reviews_list),

    # Addresses
    path('addresses/<str:address_id>', views.address_detail),
    path('addresses', views.addresses_list),

    # Seller
    path('seller/register', views.seller_register),
    path('seller/products/<str:product_id>', views.seller_product_detail),
    path('seller/products', views.seller_products),
    path('seller/orders', views.seller_orders),
    path('seller/dashboard', views.seller_dashboard),

    # Admin
    path('admin/stats', views.admin_stats),
    path('admin/users', views.admin_users),
    path('admin/sellers/<str:seller_id>/approve', views.admin_seller_approve),
    path('admin/sellers', views.admin_sellers),
    path('admin/orders', views.admin_orders),

    # Notifications
    path('notifications/<str:notification_id>/read', views.notification_read),
    path('notifications/read-all', views.notifications_read_all),
    path('notifications', views.notifications_list),

    # Coupons
    path('coupons/validate', views.coupons_validate),

    # Promotions (specific paths before parameterized ones)
    path('promotions/active', views.promotions_active),
    path('promotions/<str:promotion_id>', views.promotion_detail),
    path('promotions', views.promotions_list),

    # Shipping
    path('shipping/methods', views.shipping_methods),
]
