import uuid
import time
import json
import bcrypt
from django.core.management.base import BaseCommand
from api.models import (
    User, Account, Session, VerificationToken,
    Seller, Category, SubCategory, Brand, Product, ProductVariant,
    Inventory, Cart, CartItem, Coupon, Order, OrderItem, Payment,
    Transaction, Review, Address, Wishlist, WishlistItem,
    ProductComparison, Promotion, ShippingMethod, Notification,
    SupportTicket, SupportMessage, ActivityLog, ProductToPromotion,
)


def gen_id():
    return str(uuid.uuid4())


def now_ms():
    return int(time.time() * 1000)


def slugify(text):
    return text.lower().replace('&', 'and').replace("'", '').replace(' ', '-').replace('--', '-').replace('/', '-').replace('"', '').replace(',', '').replace('!', '').replace('?', '').replace('(', '').replace(')', '').replace(':', '').replace(';', '').replace('.', '')


def picsum_url(seed, width=400, height=400):
    return f'https://picsum.photos/seed/{seed}/{width}/{height}'


class Command(BaseCommand):
    help = 'Seed the Django database with demo data'

    def handle(self, *args, **options):
        self.stdout.write('Seeding database...')
        now = now_ms()

        # ==========================================
        # CLEAN UP - Delete in reverse dependency order
        # ==========================================
        self.stdout.write('Cleaning existing data...')

        ProductToPromotion.objects.all().delete()
        ActivityLog.objects.all().delete()
        SupportMessage.objects.all().delete()
        SupportTicket.objects.all().delete()
        Transaction.objects.all().delete()
        Payment.objects.all().delete()
        OrderItem.objects.all().delete()
        Order.objects.all().delete()
        CartItem.objects.all().delete()
        Cart.objects.all().delete()
        WishlistItem.objects.all().delete()
        Wishlist.objects.all().delete()
        ProductComparison.objects.all().delete()
        Notification.objects.all().delete()
        Review.objects.all().delete()
        Inventory.objects.all().delete()
        ProductVariant.objects.all().delete()
        Product.objects.all().delete()
        Promotion.objects.all().delete()
        Coupon.objects.all().delete()
        ShippingMethod.objects.all().delete()
        Address.objects.all().delete()
        Seller.objects.all().delete()
        Brand.objects.all().delete()
        SubCategory.objects.all().delete()
        Category.objects.all().delete()
        Session.objects.all().delete()
        Account.objects.all().delete()
        VerificationToken.objects.all().delete()
        User.objects.all().delete()

        self.stdout.write(self.style.SUCCESS('Cleaned existing data'))

        # ==========================================
        # 1. USERS
        # ==========================================
        self.stdout.write('Creating users...')

        admin_hash = bcrypt.hashpw('admin123'.encode('utf-8'), bcrypt.gensalt(10)).decode('utf-8')
        seller_hash = bcrypt.hashpw('seller123'.encode('utf-8'), bcrypt.gensalt(10)).decode('utf-8')
        client_hash = bcrypt.hashpw('client123'.encode('utf-8'), bcrypt.gensalt(10)).decode('utf-8')

        admin_user = User.objects.create(
            id=gen_id(), email='admin@marketplace.com', name='Admin User',
            password=admin_hash, role='ADMIN', emailVerified=now,
            isActive=True, createdAt=now, updatedAt=now,
        )
        seller1_user = User.objects.create(
            id=gen_id(), email='seller1@shop.com', name='John Tech',
            password=seller_hash, role='SELLER', emailVerified=now,
            isActive=True, createdAt=now, updatedAt=now,
        )
        seller2_user = User.objects.create(
            id=gen_id(), email='seller2@shop.com', name='Marie Fashion',
            password=seller_hash, role='SELLER', emailVerified=now,
            isActive=True, createdAt=now, updatedAt=now,
        )
        seller3_user = User.objects.create(
            id=gen_id(), email='seller3@shop.com', name='Pierre Maison',
            password=seller_hash, role='SELLER', emailVerified=now,
            isActive=True, createdAt=now, updatedAt=now,
        )
        client1_user = User.objects.create(
            id=gen_id(), email='client1@test.com', name='Alice Martin',
            password=client_hash, role='CLIENT', emailVerified=now,
            isActive=True, createdAt=now, updatedAt=now,
        )
        client2_user = User.objects.create(
            id=gen_id(), email='client2@test.com', name='Bob Dupont',
            password=client_hash, role='CLIENT', emailVerified=now,
            isActive=True, createdAt=now, updatedAt=now,
        )
        client3_user = User.objects.create(
            id=gen_id(), email='client3@test.com', name='Claire Bernard',
            password=client_hash, role='CLIENT', emailVerified=now,
            isActive=True, createdAt=now, updatedAt=now,
        )

        self.stdout.write('  Created 7 users')

        # ==========================================
        # 2. CATEGORIES
        # ==========================================
        self.stdout.write('Creating categories...')

        category_data = [
            {'name': 'Electronics', 'icon': '\U0001f4bb', 'description': 'Latest gadgets and electronic devices'},
            {'name': 'Fashion', 'icon': '\U0001f457', 'description': 'Clothing, shoes, and accessories'},
            {'name': 'Home & Garden', 'icon': '\U0001f3e0', 'description': 'Furniture, decor, and garden supplies'},
            {'name': 'Sports', 'icon': '\u26bd', 'description': 'Sports equipment and activewear'},
            {'name': 'Books', 'icon': '\U0001f4da', 'description': 'Books, ebooks, and audiobooks'},
            {'name': 'Beauty', 'icon': '\U0001f484', 'description': 'Skincare, makeup, and beauty products'},
            {'name': 'Toys', 'icon': '\U0001f9f8', 'description': 'Toys, games, and hobbies'},
            {'name': 'Automotive', 'icon': '\U0001f697', 'description': 'Car parts, accessories, and tools'},
        ]

        categories = {}
        for i, cat in enumerate(category_data):
            categories[cat['name']] = Category.objects.create(
                id=gen_id(), name=cat['name'], slug=slugify(cat['name']),
                description=cat['description'], icon=cat['icon'],
                isActive=True, sortOrder=i, createdAt=now, updatedAt=now,
            )

        self.stdout.write(f'  Created {len(category_data)} categories')

        # ==========================================
        # 3. SUBCATEGORIES
        # ==========================================
        self.stdout.write('Creating subcategories...')

        sub_category_data = {
            'Electronics': [
                {'name': 'Smartphones', 'description': 'Mobile phones and accessories'},
                {'name': 'Laptops', 'description': 'Laptop computers and notebooks'},
                {'name': 'Headphones', 'description': 'Over-ear, on-ear, and in-ear headphones'},
            ],
            'Fashion': [
                {'name': "Men's Clothing", 'description': 'Shirts, pants, and outerwear for men'},
                {'name': "Women's Clothing", 'description': 'Dresses, tops, and outerwear for women'},
                {'name': 'Shoes', 'description': 'Footwear for all occasions'},
            ],
            'Home & Garden': [
                {'name': 'Furniture', 'description': 'Chairs, tables, and storage solutions'},
                {'name': 'Kitchen', 'description': 'Kitchen appliances and cookware'},
                {'name': 'Decor', 'description': 'Wall art, candles, and decorative items'},
            ],
            'Sports': [
                {'name': 'Fitness', 'description': 'Gym equipment and workout gear'},
                {'name': 'Outdoor', 'description': 'Camping, hiking, and outdoor gear'},
                {'name': 'Team Sports', 'description': 'Equipment for team sports'},
            ],
            'Books': [
                {'name': 'Fiction', 'description': 'Novels, short stories, and poetry'},
                {'name': 'Non-Fiction', 'description': 'Biographies, self-help, and educational'},
                {'name': "Children's Books", 'description': 'Picture books and young readers'},
            ],
            'Beauty': [
                {'name': 'Skincare', 'description': 'Moisturizers, serums, and treatments'},
                {'name': 'Makeup', 'description': 'Foundation, lipstick, and eye makeup'},
                {'name': 'Fragrances', 'description': 'Perfumes and colognes'},
            ],
            'Toys': [
                {'name': 'Board Games', 'description': 'Family and strategy board games'},
                {'name': 'Action Figures', 'description': 'Collectible figures and playsets'},
                {'name': 'Building Sets', 'description': 'LEGO and construction toys'},
            ],
            'Automotive': [
                {'name': 'Car Parts', 'description': 'Replacement parts and components'},
                {'name': 'Accessories', 'description': 'Interior and exterior car accessories'},
                {'name': 'Tools', 'description': 'Automotive tools and equipment'},
            ],
        }

        sub_categories = {}
        for cat_name, subs in sub_category_data.items():
            for i, sub in enumerate(subs):
                key = f"{cat_name}-{sub['name']}"
                sub_categories[key] = SubCategory.objects.create(
                    id=gen_id(), name=sub['name'], slug=slugify(sub['name']),
                    description=sub['description'], isActive=True, sortOrder=i,
                    categoryId=categories[cat_name], createdAt=now, updatedAt=now,
                )

        self.stdout.write(f'  Created {len(sub_categories)} subcategories')

        # ==========================================
        # 4. BRANDS
        # ==========================================
        self.stdout.write('Creating brands...')

        brand_data = [
            {'name': 'Apple', 'description': 'Innovative technology and consumer electronics'},
            {'name': 'Samsung', 'description': 'Global leader in electronics and technology'},
            {'name': 'Nike', 'description': 'World-renowned athletic apparel and footwear'},
            {'name': 'Adidas', 'description': 'Sportswear and lifestyle brand'},
            {'name': 'Sony', 'description': 'Entertainment and electronics pioneer'},
            {'name': 'LG', 'description': 'Home appliances and electronics'},
            {'name': 'HP', 'description': 'Computing and printing solutions'},
            {'name': 'Dell', 'description': 'Computer technology and solutions'},
            {'name': 'Bosch', 'description': 'Engineering and electronics company'},
            {'name': 'Philips', 'description': 'Health technology and consumer lifestyle'},
            {'name': 'LEGO', 'description': 'Iconic building toys and construction sets'},
            {'name': "L'Oreal", 'description': 'Global leader in beauty and cosmetics'},
            {'name': 'Hasbro', 'description': 'Toy and board game manufacturer'},
            {'name': 'Castrol', 'description': 'Automotive lubricants and accessories'},
            {'name': 'Penguin', 'description': 'Renowned book publishing house'},
        ]

        brands = {}
        for brand in brand_data:
            brands[brand['name']] = Brand.objects.create(
                id=gen_id(), name=brand['name'], slug=slugify(brand['name']),
                description=brand['description'], isActive=True, createdAt=now, updatedAt=now,
            )

        self.stdout.write(f'  Created {len(brand_data)} brands')

        # ==========================================
        # 5. SELLERS
        # ==========================================
        self.stdout.write('Creating sellers...')

        seller1 = Seller.objects.create(
            id=gen_id(), userId=seller1_user, shopName='TechZone', shopSlug='techzone',
            shopDescription='Your one-stop shop for the latest electronics and tech gadgets. We offer premium products from top brands with fast shipping and excellent customer service.',
            shopLogo=picsum_url('techzone-logo', 200, 200),
            shopBanner=picsum_url('techzone-banner', 1200, 400),
            commission=10.0, isApproved=True, isFeatured=True, rating=4.8, totalSales=1250,
            bankInfo=json.dumps({'bank': 'Bank A', 'account': '****1234'}),
            createdAt=now, updatedAt=now,
        )
        seller2 = Seller.objects.create(
            id=gen_id(), userId=seller2_user, shopName='FashionHub', shopSlug='fashionhub',
            shopDescription='Discover the latest trends in fashion and lifestyle. From casual wear to premium brands, we have everything you need to look your best.',
            shopLogo=picsum_url('fashionhub-logo', 200, 200),
            shopBanner=picsum_url('fashionhub-banner', 1200, 400),
            commission=12.0, isApproved=True, isFeatured=True, rating=4.6, totalSales=890,
            bankInfo=json.dumps({'bank': 'Bank B', 'account': '****5678'}),
            createdAt=now, updatedAt=now,
        )
        seller3 = Seller.objects.create(
            id=gen_id(), userId=seller3_user, shopName='HomeEssentials', shopSlug='homeessentials',
            shopDescription='Your destination for home, garden, beauty, and books. We curate quality products for everyday living, from kitchen essentials to best-selling reads.',
            shopLogo=picsum_url('homeessentials-logo', 200, 200),
            shopBanner=picsum_url('homeessentials-banner', 1200, 400),
            commission=11.0, isApproved=True, isFeatured=True, rating=4.5, totalSales=650,
            bankInfo=json.dumps({'bank': 'Bank C', 'account': '****9012'}),
            createdAt=now, updatedAt=now,
        )

        self.stdout.write('  Created 3 sellers')

        # ==========================================
        # 6. PRODUCTS
        # ==========================================
        self.stdout.write('Creating products...')

        product_seeds = [
            # Seller 1 (TechZone) - 10 products
            {'name': 'iPhone 15 Pro Max', 'description': 'The most powerful iPhone ever with A17 Pro chip, titanium design, and advanced camera system. Capture stunning photos and videos with the 48MP main camera.', 'shortDesc': 'Apple iPhone 15 Pro Max 256GB', 'sku': 'TZ-IPH15PM-256', 'price': 5450000, 'comparePrice': 5900000, 'costPrice': 2725000, 'category': 'Electronics', 'subCategory': 'Smartphones', 'brand': 'Apple', 'seller': seller1, 'isFeatured': True, 'weight': 0.221, 'tags': ['iphone', 'apple', 'smartphone', '5g', 'pro'], 'rating': 4.8, 'reviewCount': 312, 'viewCount': 8920, 'salesCount': 342},
            {'name': 'Samsung Galaxy S24 Ultra', 'description': 'Experience the future with Galaxy AI. The S24 Ultra features a stunning 6.8" Dynamic AMOLED display, S Pen, and a powerful 200MP camera.', 'shortDesc': 'Samsung Galaxy S24 Ultra 512GB', 'sku': 'TZ-SGS24U-512', 'price': 5900000, 'comparePrice': 6400000, 'costPrice': 2950000, 'category': 'Electronics', 'subCategory': 'Smartphones', 'brand': 'Samsung', 'seller': seller1, 'isFeatured': True, 'weight': 0.232, 'tags': ['samsung', 'galaxy', 'smartphone', '5g', 's-pen'], 'rating': 4.7, 'reviewCount': 234, 'viewCount': 7650, 'salesCount': 289},
            {'name': 'MacBook Pro 16" M3 Max', 'description': 'Supercharged by M3 Max. The MacBook Pro delivers unprecedented performance with up to 22 hours of battery life. Perfect for professionals and creatives.', 'shortDesc': 'Apple MacBook Pro 16" M3 Max', 'sku': 'TZ-MBP16M3-1TB', 'price': 15900000, 'costPrice': 7950000, 'category': 'Electronics', 'subCategory': 'Laptops', 'brand': 'Apple', 'seller': seller1, 'isFeatured': True, 'weight': 2.14, 'tags': ['macbook', 'apple', 'laptop', 'm3', 'professional'], 'rating': 4.9, 'reviewCount': 189, 'viewCount': 5430, 'salesCount': 156},
            {'name': 'Dell XPS 15', 'description': 'Premium ultrabook with stunning 15.6" OLED display, Intel Core i9 processor, and NVIDIA RTX 4070 graphics. Designed for creators and professionals.', 'shortDesc': 'Dell XPS 15 OLED i9/RTX4070', 'sku': 'TZ-XPS15-I9', 'price': 10000000, 'comparePrice': 11300000, 'costPrice': 5000000, 'category': 'Electronics', 'subCategory': 'Laptops', 'brand': 'Dell', 'seller': seller1, 'isFeatured': False, 'weight': 1.86, 'tags': ['dell', 'xps', 'laptop', 'oled', 'ultrabook'], 'rating': 4.5, 'reviewCount': 127, 'viewCount': 3420, 'salesCount': 89},
            {'name': 'Sony WH-1000XM5', 'description': 'Industry-leading noise cancellation with Auto NC Optimizer. Crystal clear hands-free calling with 4 beamforming microphones. Up to 30 hours of battery life.', 'shortDesc': 'Sony WH-1000XM5 Wireless Headphones', 'sku': 'TZ-SNYXM5-BLK', 'price': 1590000, 'comparePrice': 1800000, 'costPrice': 795000, 'category': 'Electronics', 'subCategory': 'Headphones', 'brand': 'Sony', 'seller': seller1, 'isFeatured': True, 'weight': 0.25, 'tags': ['sony', 'headphones', 'noise-cancelling', 'wireless', 'bluetooth'], 'rating': 4.8, 'reviewCount': 456, 'viewCount': 12340, 'salesCount': 567},
            {'name': 'HP Spectre x360 14', 'description': 'Elegant 2-in-1 convertible laptop with Intel Evo platform, 14" OLED touch display, and all-day battery life. Perfect for on-the-go professionals.', 'shortDesc': 'HP Spectre x360 14" OLED', 'sku': 'TZ-HPSPX360-14', 'price': 7250000, 'costPrice': 3625000, 'category': 'Electronics', 'subCategory': 'Laptops', 'brand': 'HP', 'seller': seller1, 'isFeatured': False, 'weight': 1.34, 'tags': ['hp', 'spectre', 'laptop', '2-in-1', 'convertible'], 'rating': 4.3, 'reviewCount': 89, 'viewCount': 2180, 'salesCount': 67},
            {'name': 'Samsung Galaxy Buds2 Pro', 'description': 'Hi-Fi sound with 24-bit audio processing. Intelligent ANC with 3 microphones. IPX7 water resistant for active lifestyles.', 'shortDesc': 'Samsung Galaxy Buds2 Pro', 'sku': 'TZ-SGBUDS2P', 'price': 820000, 'comparePrice': 1050000, 'costPrice': 410000, 'category': 'Electronics', 'subCategory': 'Headphones', 'brand': 'Samsung', 'seller': seller1, 'isFeatured': False, 'weight': 0.03, 'tags': ['samsung', 'earbuds', 'wireless', 'anc', 'bluetooth'], 'rating': 4.4, 'reviewCount': 198, 'viewCount': 4560, 'salesCount': 134},
            {'name': 'LG Gram 17', 'description': 'The lightest 17" laptop at just 1.35kg. Full HD IPS display, Intel Core i7, and an incredible 20-hour battery life.', 'shortDesc': 'LG Gram 17" Ultra-Light Laptop', 'sku': 'TZ-LGG17-I7', 'price': 6800000, 'costPrice': 3400000, 'category': 'Electronics', 'subCategory': 'Laptops', 'brand': 'LG', 'seller': seller1, 'isFeatured': False, 'weight': 1.35, 'tags': ['lg', 'gram', 'laptop', 'ultralight', '17-inch'], 'rating': 4.2, 'reviewCount': 56, 'viewCount': 1580, 'salesCount': 42},
            {'name': 'Bosch Power Drill Set', 'description': 'Professional-grade cordless drill with 2-speed gearbox, electronic cell protection, and LED light. Includes 50-piece accessory set.', 'shortDesc': 'Bosch Professional 18V Drill Set', 'sku': 'TZ-BSCH-DRILL', 'price': 680000, 'comparePrice': 860000, 'costPrice': 340000, 'category': 'Automotive', 'subCategory': 'Tools', 'brand': 'Bosch', 'seller': seller1, 'isFeatured': False, 'weight': 2.5, 'tags': ['bosch', 'drill', 'power-tools', 'cordless', 'professional'], 'rating': 4.5, 'reviewCount': 167, 'viewCount': 3890, 'salesCount': 112},
            {'name': 'Philips Hue Starter Kit', 'description': 'Smart lighting starter kit with 3 color-changing bulbs and Hue Bridge. Control with voice, app, or automations. Works with Alexa and Google Home.', 'shortDesc': 'Philips Hue Smart Light Starter Kit', 'sku': 'TZ-PHUE-START', 'price': 410000, 'costPrice': 205000, 'category': 'Home & Garden', 'subCategory': 'Decor', 'brand': 'Philips', 'seller': seller1, 'isFeatured': False, 'weight': 0.6, 'tags': ['philips', 'hue', 'smart-home', 'lighting', 'iot'], 'rating': 4.6, 'reviewCount': 203, 'viewCount': 5670, 'salesCount': 178},
            # Seller 2 (FashionHub) - 12 products
            {'name': 'Nike Air Max 270', 'description': "The Nike Air Max 270 features Nike's biggest heel Air unit yet for a super soft ride that feels as impossible as it looks. Visible Max Air unit delivers maximum cushioning.", 'shortDesc': 'Nike Air Max 270 Running Shoes', 'sku': 'FH-NKAM270-BLK', 'price': 725000, 'comparePrice': 860000, 'costPrice': 362500, 'category': 'Fashion', 'subCategory': 'Shoes', 'brand': 'Nike', 'seller': seller2, 'isFeatured': True, 'weight': 0.35, 'tags': ['nike', 'air-max', 'running', 'shoes', 'sneakers'], 'rating': 4.5, 'reviewCount': 278, 'viewCount': 6780, 'salesCount': 234},
            {'name': 'Adidas Ultraboost 23', 'description': 'Energy-returning Boost cushioning combined with a Primeknit+ upper makes the Ultraboost 23 our most responsive running shoe yet. Made with Parley Ocean Plastic.', 'shortDesc': 'Adidas Ultraboost 23 Running Shoes', 'sku': 'FH-ADUB23-WHT', 'price': 860000, 'costPrice': 430000, 'category': 'Fashion', 'subCategory': 'Shoes', 'brand': 'Adidas', 'seller': seller2, 'isFeatured': True, 'weight': 0.32, 'tags': ['adidas', 'ultraboost', 'running', 'shoes', 'sustainable'], 'rating': 4.7, 'reviewCount': 345, 'viewCount': 8920, 'salesCount': 267},
            {'name': 'Classic Denim Jacket', 'description': 'Timeless denim jacket crafted from premium cotton. Features classic button closure, chest pockets, and adjustable waist tabs. A wardrobe essential.', 'shortDesc': "Men's Classic Denim Jacket", 'sku': 'FH-DNMJKT-M-BLU', 'price': 410000, 'comparePrice': 545000, 'costPrice': 205000, 'category': 'Fashion', 'subCategory': "Men's Clothing", 'brand': 'Nike', 'seller': seller2, 'isFeatured': False, 'weight': 0.7, 'tags': ['denim', 'jacket', 'casual', 'mens', 'classic'], 'rating': 4.2, 'reviewCount': 89, 'viewCount': 2340, 'salesCount': 78},
            {'name': 'Floral Summer Dress', 'description': 'Elegant floral print summer dress in soft flowing fabric. Features a flattering V-neckline, adjustable waist tie, and side pockets. Perfect for warm days.', 'shortDesc': "Women's Floral Summer Dress", 'sku': 'FH-FLDRS-W-MLT', 'price': 320000, 'costPrice': 160000, 'category': 'Fashion', 'subCategory': "Women's Clothing", 'brand': 'Adidas', 'seller': seller2, 'isFeatured': True, 'weight': 0.25, 'tags': ['dress', 'floral', 'summer', 'womens', 'casual'], 'rating': 4.0, 'reviewCount': 67, 'viewCount': 1890, 'salesCount': 56},
            {'name': 'Premium Wool Overcoat', 'description': 'Luxurious wool blend overcoat with a tailored fit. Features notched lapels, double-breasted closure, and interior pockets. A sophisticated addition to any wardrobe.', 'shortDesc': "Women's Premium Wool Overcoat", 'sku': 'FH-WLCOAT-W-CAM', 'price': 1135000, 'comparePrice': 1500000, 'costPrice': 567500, 'category': 'Fashion', 'subCategory': "Women's Clothing", 'brand': 'Nike', 'seller': seller2, 'isFeatured': False, 'weight': 1.2, 'tags': ['overcoat', 'wool', 'premium', 'womens', 'winter'], 'rating': 4.3, 'reviewCount': 45, 'viewCount': 1230, 'salesCount': 34},
            {'name': 'Athletic Performance T-Shirt', 'description': 'High-performance moisture-wicking t-shirt designed for intense workouts. Features Dri-FIT technology, raglan sleeves, and reflective details.', 'shortDesc': "Men's Athletic Performance T-Shirt", 'sku': 'FH-ATHTSHIRT-M', 'price': 180000, 'costPrice': 90000, 'category': 'Fashion', 'subCategory': "Men's Clothing", 'brand': 'Nike', 'seller': seller2, 'isFeatured': False, 'weight': 0.15, 'tags': ['t-shirt', 'athletic', 'dri-fit', 'mens', 'workout'], 'rating': 4.4, 'reviewCount': 156, 'viewCount': 4560, 'salesCount': 189},
            {'name': 'Yoga Mat Premium', 'description': 'Extra thick 6mm yoga mat with non-slip surface on both sides. Made from eco-friendly TPE material. Includes carrying strap.', 'shortDesc': 'Premium Non-Slip Yoga Mat', 'sku': 'FH-YOGAMAT-GRN', 'price': 225000, 'comparePrice': 320000, 'costPrice': 112500, 'category': 'Sports', 'subCategory': 'Fitness', 'brand': 'Adidas', 'seller': seller2, 'isFeatured': False, 'weight': 1.5, 'tags': ['yoga', 'mat', 'fitness', 'eco-friendly', 'non-slip'], 'rating': 4.6, 'reviewCount': 234, 'viewCount': 5670, 'salesCount': 145},
            {'name': 'Running Performance Shorts', 'description': 'Lightweight running shorts with built-in briefs and moisture management. Features zippered side pockets and reflective logo.', 'shortDesc': "Women's Running Performance Shorts", 'sku': 'FH-RUNSHRT-W', 'price': 205000, 'costPrice': 102500, 'category': 'Sports', 'subCategory': 'Fitness', 'brand': 'Adidas', 'seller': seller2, 'isFeatured': False, 'weight': 0.12, 'tags': ['shorts', 'running', 'womens', 'athletic', 'lightweight'], 'rating': 4.3, 'reviewCount': 112, 'viewCount': 2890, 'salesCount': 98},
            {'name': 'Camping Tent 4-Person', 'description': 'Spacious 4-person dome tent with weather-resistant design. Easy setup with fiberglass poles, mesh ventilation, and included rainfly.', 'shortDesc': '4-Person Camping Dome Tent', 'sku': 'FH-CMPGTNT-4P', 'price': 590000, 'costPrice': 295000, 'category': 'Sports', 'subCategory': 'Outdoor', 'brand': 'Adidas', 'seller': seller2, 'isFeatured': False, 'weight': 4.5, 'tags': ['camping', 'tent', 'outdoor', '4-person', 'waterproof'], 'rating': 4.1, 'reviewCount': 78, 'viewCount': 2340, 'salesCount': 56},
            {'name': 'Luxury Skincare Set', 'description': 'Complete skincare routine in one set: cleanser, toner, serum, moisturizer, and eye cream. Formulated with hyaluronic acid and vitamin C for radiant skin.', 'shortDesc': '5-Piece Luxury Skincare Gift Set', 'sku': 'FH-SKINSET-5PC', 'price': 455000, 'comparePrice': 635000, 'costPrice': 227500, 'category': 'Beauty', 'subCategory': 'Skincare', 'brand': "L'Oreal", 'seller': seller2, 'isFeatured': True, 'weight': 0.8, 'tags': ['skincare', 'beauty', 'gift-set', 'hyaluronic-acid', 'vitamin-c'], 'rating': 4.7, 'reviewCount': 312, 'viewCount': 7890, 'salesCount': 234},
            {'name': 'LEGO Architecture Skyline', 'description': 'Build iconic city skylines with this detailed LEGO Architecture set. Features famous landmarks and a decorative nameplate. Perfect for display.', 'shortDesc': 'LEGO Architecture Skyline Collection', 'sku': 'FH-LEGARCH-SKY', 'price': 365000, 'costPrice': 182500, 'category': 'Toys', 'subCategory': 'Building Sets', 'brand': 'LEGO', 'seller': seller2, 'isFeatured': False, 'weight': 1.2, 'tags': ['lego', 'architecture', 'building', 'display', 'collectible'], 'rating': 4.6, 'reviewCount': 145, 'viewCount': 3450, 'salesCount': 89},
            {'name': 'Wireless Charging Pad', 'description': 'Universal Qi wireless charging pad with 15W fast charging. Compatible with all Qi-enabled devices. Slim design with LED indicator.', 'shortDesc': '15W Fast Wireless Charging Pad', 'sku': 'TZ-WCHRG-15W', 'price': 135000, 'comparePrice': 180000, 'costPrice': 67500, 'category': 'Electronics', 'subCategory': 'Smartphones', 'brand': 'Samsung', 'seller': seller1, 'isFeatured': False, 'weight': 0.1, 'tags': ['wireless', 'charger', 'qi', 'fast-charging', 'universal'], 'rating': 4.1, 'reviewCount': 234, 'viewCount': 5670, 'salesCount': 178},
            # Seller 3 (HomeEssentials) - 13 products
            {'name': 'The Art of Programming', 'description': 'A comprehensive guide to modern programming practices. Covers algorithms, data structures, design patterns, and best practices used by top software engineers worldwide.', 'shortDesc': 'The Art of Programming - Complete Guide', 'sku': 'HE-ARTPROG-BK', 'price': 225000, 'comparePrice': 275000, 'costPrice': 112500, 'category': 'Books', 'subCategory': 'Non-Fiction', 'brand': 'Penguin', 'seller': seller3, 'isFeatured': True, 'weight': 0.65, 'tags': ['programming', 'computer-science', 'algorithms', 'education', 'textbook'], 'rating': 4.8, 'reviewCount': 89, 'viewCount': 2340, 'salesCount': 156},
            {'name': 'World History Encyclopedia', 'description': 'Explore the fascinating journey of human civilization from ancient times to the modern era. Richly illustrated with maps, timelines, and expert commentary.', 'shortDesc': 'World History Encyclopedia - Illustrated', 'sku': 'HE-WLDHIST-BK', 'price': 180000, 'comparePrice': 225000, 'costPrice': 90000, 'category': 'Books', 'subCategory': 'Non-Fiction', 'brand': 'Penguin', 'seller': seller3, 'isFeatured': False, 'weight': 1.2, 'tags': ['history', 'encyclopedia', 'reference', 'education', 'illustrated'], 'rating': 4.6, 'reviewCount': 56, 'viewCount': 1230, 'salesCount': 78},
            {'name': "Children's Adventure Stories", 'description': 'A delightful collection of adventure stories for young readers. Features brave heroes, magical worlds, and important life lessons. Perfect for ages 6-12.', 'shortDesc': "Children's Adventure Stories Collection", 'sku': 'HE-CHLDAVT-BK', 'price': 115000, 'costPrice': 57500, 'category': 'Books', 'subCategory': "Children's Books", 'brand': 'Penguin', 'seller': seller3, 'isFeatured': False, 'weight': 0.45, 'tags': ['children', 'adventure', 'stories', 'kids', 'illustrated'], 'rating': 4.4, 'reviewCount': 127, 'viewCount': 3450, 'salesCount': 189},
            {'name': 'Long-Lasting Lipstick Collection', 'description': 'Set of 6 vibrant, long-wearing lipsticks with moisturizing formula. Smudge-proof for up to 12 hours. Enriched with vitamin E and shea butter for comfortable all-day wear.', 'shortDesc': '6-Piece Long-Lasting Lipstick Set', 'sku': 'HE-LIPSTCK-6PC', 'price': 135000, 'comparePrice': 180000, 'costPrice': 67500, 'category': 'Beauty', 'subCategory': 'Makeup', 'brand': "L'Oreal", 'seller': seller3, 'isFeatured': False, 'weight': 0.15, 'tags': ['lipstick', 'makeup', 'long-lasting', 'beauty', 'collection'], 'rating': 4.5, 'reviewCount': 198, 'viewCount': 5670, 'salesCount': 167},
            {'name': 'Premium Cologne Noir', 'description': 'An intense, sophisticated fragrance with notes of bergamot, black pepper, and leather. Long-lasting 8-hour performance in an elegant 100ml glass bottle.', 'shortDesc': 'Premium Cologne Noir 100ml', 'sku': 'HE-COLGNOIR-100', 'price': 365000, 'comparePrice': 455000, 'costPrice': 182500, 'category': 'Beauty', 'subCategory': 'Fragrances', 'brand': "L'Oreal", 'seller': seller3, 'isFeatured': True, 'weight': 0.25, 'tags': ['cologne', 'fragrance', 'premium', 'men', 'long-lasting'], 'rating': 4.3, 'reviewCount': 89, 'viewCount': 2340, 'salesCount': 67},
            {'name': 'RC Racing Car Pro', 'description': 'High-speed remote control racing car with 2.4GHz controller. Reaches speeds up to 30km/h with responsive steering and durable shock-absorbing chassis.', 'shortDesc': 'RC Racing Car Pro 2.4GHz', 'sku': 'HE-RCRACE-PRO', 'price': 275000, 'comparePrice': 340000, 'costPrice': 137500, 'category': 'Toys', 'subCategory': 'Action Figures', 'brand': 'Hasbro', 'seller': seller3, 'isFeatured': False, 'weight': 0.9, 'tags': ['rc', 'racing', 'remote-control', 'car', 'toy'], 'rating': 4.2, 'reviewCount': 67, 'viewCount': 1890, 'salesCount': 45},
            {'name': 'Strategy Board Game Deluxe', 'description': 'Award-winning strategy board game for 2-6 players. Features premium wooden pieces, detailed game board, and 200+ action cards. Average playtime 90 minutes.', 'shortDesc': 'Deluxe Strategy Board Game', 'sku': 'HE-BRDGME-DLX', 'price': 160000, 'comparePrice': 205000, 'costPrice': 80000, 'category': 'Toys', 'subCategory': 'Board Games', 'brand': 'Hasbro', 'seller': seller3, 'isFeatured': True, 'weight': 1.1, 'tags': ['board-game', 'strategy', 'family', 'deluxe', 'wooden'], 'rating': 4.7, 'reviewCount': 156, 'viewCount': 3780, 'salesCount': 112},
            {'name': 'Car Phone Mount Ultra', 'description': 'Universal car phone mount with 360-degree rotation and one-hand operation. Strong suction cup and adjustable clamp fits all phone sizes. Air vent and dashboard mount options.', 'shortDesc': 'Ultra-Grip Car Phone Mount', 'sku': 'HE-CRPHNMNT-UL', 'price': 115000, 'comparePrice': 160000, 'costPrice': 57500, 'category': 'Automotive', 'subCategory': 'Accessories', 'brand': 'Castrol', 'seller': seller3, 'isFeatured': False, 'weight': 0.15, 'tags': ['car', 'phone-mount', 'dashboard', 'universal', 'hands-free'], 'rating': 4.1, 'reviewCount': 234, 'viewCount': 5670, 'salesCount': 178},
            {'name': 'LED Headlight Conversion Kit', 'description': 'H4 LED headlight conversion kit with 8000 lumens per pair. 6000K white light, IP68 waterproof, and 50,000-hour lifespan. Plug-and-play installation.', 'shortDesc': 'H4 LED Headlight Conversion Kit 8000LM', 'sku': 'HE-LEDHL-H4', 'price': 320000, 'comparePrice': 410000, 'costPrice': 160000, 'category': 'Automotive', 'subCategory': 'Car Parts', 'brand': 'Castrol', 'seller': seller3, 'isFeatured': False, 'weight': 0.35, 'tags': ['led', 'headlight', 'conversion', 'h4', 'automotive'], 'rating': 4.4, 'reviewCount': 89, 'viewCount': 2340, 'salesCount': 56},
            {'name': 'Ergonomic Office Chair', 'description': 'Premium ergonomic office chair with adjustable lumbar support, breathable mesh back, and 4D armrests. Supports up to 150kg with smooth-rolling casters.', 'shortDesc': 'Ergonomic Mesh Office Chair', 'sku': 'HE-ERGCHR-MSH', 'price': 1360000, 'comparePrice': 1815000, 'costPrice': 680000, 'category': 'Home & Garden', 'subCategory': 'Furniture', 'brand': 'Philips', 'seller': seller3, 'isFeatured': True, 'weight': 18.0, 'tags': ['ergonomic', 'office-chair', 'mesh', 'furniture', 'adjustable'], 'rating': 4.5, 'reviewCount': 78, 'viewCount': 2340, 'salesCount': 45},
            {'name': 'Non-Stick Cookware Set 12pc', 'description': 'Complete 12-piece non-stick cookware set including pots, pans, and lids. PFOA-free ceramic coating, dishwasher safe, and compatible with all cooktops including induction.', 'shortDesc': '12-Piece Non-Stick Cookware Set', 'sku': 'HE-COOKWR-12PC', 'price': 680000, 'comparePrice': 910000, 'costPrice': 340000, 'category': 'Home & Garden', 'subCategory': 'Kitchen', 'brand': 'Philips', 'seller': seller3, 'isFeatured': False, 'weight': 6.5, 'tags': ['cookware', 'non-stick', 'kitchen', 'induction', 'ceramic'], 'rating': 4.6, 'reviewCount': 145, 'viewCount': 3890, 'salesCount': 98},
            {'name': 'Adjustable Dumbbell Set 25kg', 'description': 'Space-saving adjustable dumbbell set from 2.5kg to 25kg per dumbbell. Quick-change dial mechanism, durable steel construction, and included storage tray.', 'shortDesc': 'Adjustable Dumbbell Set 2.5-25kg', 'sku': 'HE-ADMBL-25KG', 'price': 860000, 'comparePrice': 1135000, 'costPrice': 430000, 'category': 'Sports', 'subCategory': 'Fitness', 'brand': 'Adidas', 'seller': seller3, 'isFeatured': True, 'weight': 28.0, 'tags': ['dumbbell', 'adjustable', 'fitness', 'strength', 'home-gym'], 'rating': 4.4, 'reviewCount': 112, 'viewCount': 2890, 'salesCount': 78},
            {'name': 'Football Pro Official Size 5', 'description': 'Official size 5 football with FIFA Quality Pro certification. Thermal-bonded panels for consistent flight, textured surface for enhanced grip and control.', 'shortDesc': 'Official Size 5 Football Pro', 'sku': 'HE-FTBALL-PRO5', 'price': 160000, 'comparePrice': 205000, 'costPrice': 80000, 'category': 'Sports', 'subCategory': 'Team Sports', 'brand': 'Nike', 'seller': seller3, 'isFeatured': False, 'weight': 0.43, 'tags': ['football', 'soccer', 'official', 'size-5', 'fifa'], 'rating': 4.3, 'reviewCount': 89, 'viewCount': 2340, 'salesCount': 67},
        ]

        products = []
        for seed in product_seeds:
            product_slug = slugify(seed['name'])
            images = json.dumps([
                picsum_url(f'{product_slug}-1'),
                picsum_url(f'{product_slug}-2'),
                picsum_url(f'{product_slug}-3'),
            ])
            tags = json.dumps(seed['tags'])
            dimensions = json.dumps({'length': 30, 'width': 20, 'height': 10})

            product = Product.objects.create(
                id=gen_id(), name=seed['name'], slug=product_slug,
                description=seed['description'], shortDesc=seed.get('shortDesc'),
                sku=seed['sku'], price=seed['price'],
                comparePrice=seed.get('comparePrice'),
                costPrice=seed.get('costPrice'),
                images=images, isActive=True, isFeatured=seed.get('isFeatured', False),
                isDigital=False, weight=seed.get('weight'), dimensions=dimensions,
                tags=tags, rating=seed.get('rating', 0),
                reviewCount=seed.get('reviewCount', 0),
                viewCount=seed.get('viewCount', 0),
                salesCount=seed.get('salesCount', 0),
                sellerId=seed['seller'],
                categoryId=categories[seed['category']],
                subCategoryId=sub_categories[f"{seed['category']}-{seed['subCategory']}"],
                brandId=brands[seed['brand']],
                createdAt=now, updatedAt=now,
            )
            products.append(product)

        self.stdout.write(f'  Created {len(products)} products')

        # ==========================================
        # 7. PRODUCT VARIANTS
        # ==========================================
        self.stdout.write('Creating product variants...')

        variant_seeds = [
            # iPhone 15 Pro Max
            {'productIndex': 0, 'variants': [
                {'name': 'Natural Titanium', 'sku': 'TZ-IPH15PM-256-NT', 'price': 5450000, 'comparePrice': 5900000, 'attributes': {'color': 'Natural Titanium', 'storage': '256GB'}},
                {'name': 'Blue Titanium', 'sku': 'TZ-IPH15PM-256-BT', 'price': 5450000, 'comparePrice': 5900000, 'attributes': {'color': 'Blue Titanium', 'storage': '256GB'}},
                {'name': 'Black Titanium', 'sku': 'TZ-IPH15PM-256-BKT', 'price': 5450000, 'comparePrice': 5900000, 'attributes': {'color': 'Black Titanium', 'storage': '256GB'}},
            ]},
            # Samsung Galaxy S24 Ultra
            {'productIndex': 1, 'variants': [
                {'name': 'Titanium Black', 'sku': 'TZ-SGS24U-512-BK', 'price': 5900000, 'comparePrice': 6400000, 'attributes': {'color': 'Titanium Black', 'storage': '512GB'}},
                {'name': 'Titanium Violet', 'sku': 'TZ-SGS24U-512-VI', 'price': 5900000, 'comparePrice': 6400000, 'attributes': {'color': 'Titanium Violet', 'storage': '512GB'}},
            ]},
            # Nike Air Max 270
            {'productIndex': 10, 'variants': [
                {'name': 'Size 42 / Black', 'sku': 'FH-NKAM270-BLK-42', 'price': 725000, 'comparePrice': 860000, 'attributes': {'color': 'Black', 'size': '42'}},
                {'name': 'Size 43 / Black', 'sku': 'FH-NKAM270-BLK-43', 'price': 725000, 'comparePrice': 860000, 'attributes': {'color': 'Black', 'size': '43'}},
                {'name': 'Size 44 / Black', 'sku': 'FH-NKAM270-BLK-44', 'price': 725000, 'comparePrice': 860000, 'attributes': {'color': 'Black', 'size': '44'}},
                {'name': 'Size 45 / White', 'sku': 'FH-NKAM270-WHT-45', 'price': 725000, 'comparePrice': 860000, 'attributes': {'color': 'White', 'size': '45'}},
            ]},
            # Adidas Ultraboost 23
            {'productIndex': 11, 'variants': [
                {'name': 'Size 42 / Cloud White', 'sku': 'FH-ADUB23-WHT-42', 'price': 860000, 'comparePrice': 860000, 'attributes': {'color': 'Cloud White', 'size': '42'}},
                {'name': 'Size 43 / Cloud White', 'sku': 'FH-ADUB23-WHT-43', 'price': 860000, 'comparePrice': 860000, 'attributes': {'color': 'Cloud White', 'size': '43'}},
                {'name': 'Size 44 / Core Black', 'sku': 'FH-ADUB23-BLK-44', 'price': 860000, 'comparePrice': 860000, 'attributes': {'color': 'Core Black', 'size': '44'}},
            ]},
        ]

        all_variants = []
        for seed in variant_seeds:
            product = products[seed['productIndex']]
            for v in seed['variants']:
                variant = ProductVariant.objects.create(
                    id=gen_id(), productId=product, sku=v['sku'],
                    name=v['name'], price=v['price'],
                    comparePrice=v.get('comparePrice'),
                    attributes=json.dumps(v['attributes']),
                    images=json.dumps([picsum_url(v['sku'].lower())]),
                    isActive=True, createdAt=now, updatedAt=now,
                )
                all_variants.append(variant)

        self.stdout.write(f'  Created {len(all_variants)} product variants')

        # ==========================================
        # 8. INVENTORY
        # ==========================================
        self.stdout.write('Creating inventory...')

        # Product-level inventory
        inventory_map = {
            0: {'quantity': 50, 'reserved': 7},
            1: {'quantity': 50, 'reserved': 5},
            2: {'quantity': 50, 'reserved': 3},
            3: {'quantity': 50, 'reserved': 4},
            5: {'quantity': 50, 'reserved': 3},
            6: {'quantity': 50, 'reserved': 6},
            8: {'quantity': 50, 'reserved': 4},
            9: {'quantity': 50, 'reserved': 5},
            15: {'quantity': 50, 'reserved': 8},
            16: {'quantity': 50, 'reserved': 5},
            17: {'quantity': 50, 'reserved': 6},
            19: {'quantity': 50, 'reserved': 4},
            20: {'quantity': 50, 'reserved': 3},
            21: {'quantity': 50, 'reserved': 7},
            7: {'quantity': 50, 'reserved': 2},
            14: {'quantity': 50, 'reserved': 2},
            18: {'quantity': 50, 'reserved': 2},
            22: {'quantity': 50, 'reserved': 3},
            23: {'quantity': 50, 'reserved': 2},
            24: {'quantity': 50, 'reserved': 4},
            25: {'quantity': 50, 'reserved': 4},
            26: {'quantity': 50, 'reserved': 2},
            27: {'quantity': 50, 'reserved': 2},
            28: {'quantity': 50, 'reserved': 3},
            29: {'quantity': 50, 'reserved': 6},
            30: {'quantity': 50, 'reserved': 1},
            32: {'quantity': 50, 'reserved': 3},
            33: {'quantity': 50, 'reserved': 2},
            34: {'quantity': 50, 'reserved': 5},
            31: {'quantity': 50, 'reserved': 1},
        }

        inventory_count = 0
        for i, product in enumerate(products):
            has_variants = any(v.productId_id == product.id for v in all_variants)
            if not has_variants:
                inv = inventory_map.get(i, {'quantity': 50, 'reserved': 2})
                Inventory.objects.create(
                    id=gen_id(), productId=product,
                    quantity=inv['quantity'], reserved=inv['reserved'],
                    lowStockThreshold=5, warehouse='main', updatedAt=now,
                )
                inventory_count += 1

        # Variant-level inventory
        variant_inventory_map = {
            'TZ-IPH15PM-256-NT': {'quantity': 30, 'reserved': 3},
            'TZ-IPH15PM-256-BT': {'quantity': 30, 'reserved': 2},
            'TZ-IPH15PM-256-BKT': {'quantity': 30, 'reserved': 2},
            'TZ-SGS24U-512-BK': {'quantity': 30, 'reserved': 3},
            'TZ-SGS24U-512-VI': {'quantity': 30, 'reserved': 2},
            'FH-NKAM270-BLK-42': {'quantity': 30, 'reserved': 2},
            'FH-NKAM270-BLK-43': {'quantity': 30, 'reserved': 2},
            'FH-NKAM270-BLK-44': {'quantity': 30, 'reserved': 1},
            'FH-NKAM270-WHT-45': {'quantity': 30, 'reserved': 1},
            'FH-ADUB23-WHT-42': {'quantity': 30, 'reserved': 2},
            'FH-ADUB23-WHT-43': {'quantity': 30, 'reserved': 1},
            'FH-ADUB23-BLK-44': {'quantity': 30, 'reserved': 1},
        }

        for variant in all_variants:
            inv = variant_inventory_map.get(variant.sku, {'quantity': 30, 'reserved': 1})
            Inventory.objects.create(
                id=gen_id(), productId=variant.productId, variantId=variant,
                quantity=inv['quantity'], reserved=inv['reserved'],
                lowStockThreshold=5, warehouse='main', updatedAt=now,
            )
            inventory_count += 1

        self.stdout.write(f'  Created {inventory_count} inventory records')

        # ==========================================
        # 9. SHIPPING METHODS
        # ==========================================
        self.stdout.write('Creating shipping methods...')

        ShippingMethod.objects.create(
            id=gen_id(), name='Standard Delivery', description='Reliable ground shipping for everyday orders',
            price=5000, estimatedDays='5-7', isActive=True, createdAt=now, updatedAt=now,
        )
        ShippingMethod.objects.create(
            id=gen_id(), name='Express Delivery', description='Fast delivery for when you need it sooner',
            price=15000, estimatedDays='2-3', isActive=True, createdAt=now, updatedAt=now,
        )
        ShippingMethod.objects.create(
            id=gen_id(), name='Next Day Delivery', description='Guaranteed next business day delivery',
            price=25000, estimatedDays='1', isActive=True, createdAt=now, updatedAt=now,
        )

        self.stdout.write('  Created 3 shipping methods')

        # ==========================================
        # 10. PROMOTIONS
        # ==========================================
        self.stdout.write('Creating promotions...')

        start_date = now
        end_date = now + (30 * 24 * 60 * 60 * 1000)  # 30 days from now

        promo1 = Promotion.objects.create(
            id=gen_id(), name='Summer Electronics Sale',
            description='15% off all electronics this summer',
            type='PERCENTAGE', value=15, minPurchase=0, maxDiscount=200000,
            startDate=start_date, endDate=end_date, isActive=True,
            scope='CATEGORY', categoryId=categories['Electronics'],
            sellerId=seller1, createdAt=now, updatedAt=now,
        )

        promo2 = Promotion.objects.create(
            id=gen_id(), name='Fashion Week Special',
            description='50000 Ar off fashion items',
            type='FIXED_AMOUNT', value=50000, minPurchase=0, maxDiscount=50000,
            startDate=start_date, endDate=end_date, isActive=True,
            scope='SELLER', categoryId=None,
            sellerId=seller2, createdAt=now, updatedAt=now,
        )

        promo3 = Promotion.objects.create(
            id=gen_id(), name='Free Shipping on Books',
            description='Free shipping on all book orders',
            type='FREE_SHIPPING', value=0, minPurchase=0,
            startDate=start_date, endDate=end_date, isActive=True,
            scope='CATEGORY', categoryId=categories['Books'],
            sellerId=None, createdAt=now, updatedAt=now,
        )

        self.stdout.write('  Created 3 promotions')

        # ==========================================
        # 11. COUPONS
        # ==========================================
        self.stdout.write('Creating coupons...')

        Coupon.objects.create(
            id=gen_id(), code='WELCOME10',
            description='10% off for new customers',
            type='PERCENTAGE', value=10, minPurchase=100000, maxDiscount=100000,
            maxUses=1000, usedCount=45,
            startDate=start_date, endDate=now + (90 * 24 * 60 * 60 * 1000),
            isActive=True, scope='GLOBAL', createdAt=now, updatedAt=now,
        )

        Coupon.objects.create(
            id=gen_id(), code='SAVE50K',
            description='50000 Ar off on orders over 500000 Ar',
            type='FIXED_AMOUNT', value=50000, minPurchase=500000,
            maxUses=500, usedCount=123,
            startDate=start_date, endDate=now + (30 * 24 * 60 * 60 * 1000),
            isActive=True, scope='GLOBAL', createdAt=now, updatedAt=now,
        )

        Coupon.objects.create(
            id=gen_id(), code='FREESHIP',
            description='Free shipping on orders over 50000 Ar',
            type='FREE_SHIPPING', value=0, minPurchase=50000,
            maxUses=2000, usedCount=567,
            startDate=start_date, endDate=now + (90 * 24 * 60 * 60 * 1000),
            isActive=True, scope='GLOBAL', createdAt=now, updatedAt=now,
        )

        self.stdout.write('  Created 3 coupons')

        # ==========================================
        # 12. ADDRESSES
        # ==========================================
        self.stdout.write('Creating addresses...')

        # Client 1 - Alice (Antananarivo, Madagascar)
        Address.objects.create(
            id=gen_id(), userId=client1_user, label='Maison',
            firstName='Alice', lastName='Martin', phone='+261 34 12 345 67',
            street='15 Rue de l\'Independance', city='Antananarivo',
            state='Analamanga', zipCode='101', country='Madagascar',
            isDefault=True, createdAt=now, updatedAt=now,
        )
        Address.objects.create(
            id=gen_id(), userId=client1_user, label='Bureau',
            firstName='Alice', lastName='Martin', phone='+261 34 12 345 67',
            street='42 Avenue de la Republique', city='Antananarivo',
            state='Analamanga', zipCode='102', country='Madagascar',
            isDefault=False, createdAt=now, updatedAt=now,
        )

        # Client 2 - Bob
        Address.objects.create(
            id=gen_id(), userId=client2_user, label='Maison',
            firstName='Bob', lastName='Dupont', phone='+261 33 98 765 43',
            street='8 Boulevard Ratsimilaho', city='Toamasina',
            state='Atsinanana', zipCode='501', country='Madagascar',
            isDefault=True, createdAt=now, updatedAt=now,
        )

        # Client 3 - Claire
        Address.objects.create(
            id=gen_id(), userId=client3_user, label='Maison',
            firstName='Claire', lastName='Bernard', phone='+261 32 55 443 32',
            street='27 Rue Rainizanabolana', city='Fianarantsoa',
            state='Haute Matsiatra', zipCode='301', country='Madagascar',
            isDefault=True, createdAt=now, updatedAt=now,
        )

        self.stdout.write('  Created 4 addresses')

        # ==========================================
        # 13. REVIEWS
        # ==========================================
        self.stdout.write('Creating reviews...')

        review_data = [
            # Client 1 reviews (6 total)
            {'productIndex': 0, 'user': client1_user, 'rating': 5, 'title': 'Absolutely amazing phone!', 'comment': 'The camera quality is incredible and the battery lasts all day. Best iPhone yet!', 'helpfulYes': 24, 'helpfulNo': 2},
            {'productIndex': 2, 'user': client1_user, 'rating': 5, 'title': 'Powerhouse laptop', 'comment': 'This MacBook Pro handles everything I throw at it. Video editing is a breeze with the M3 Max chip.', 'helpfulYes': 31, 'helpfulNo': 1},
            {'productIndex': 10, 'user': client1_user, 'rating': 4, 'title': 'Comfortable daily wear', 'comment': 'Super comfortable for all-day wear. The Air unit provides great cushioning. Runs slightly narrow.', 'helpfulYes': 19, 'helpfulNo': 3},
            {'productIndex': 19, 'user': client1_user, 'rating': 5, 'title': 'Transformed my skincare routine', 'comment': 'This set has everything you need. My skin has never looked better. The serum is absolutely divine!', 'helpfulYes': 35, 'helpfulNo': 2},
            {'productIndex': 8, 'user': client1_user, 'rating': 4, 'title': 'Solid drill for home use', 'comment': 'Good power and the accessory set is comprehensive. Perfect for DIY projects around the house.', 'helpfulYes': 11, 'helpfulNo': 4},
            {'productIndex': 28, 'user': client1_user, 'rating': 5, 'title': 'Best family game night addition', 'comment': 'We play this every weekend now. The wooden pieces are high quality and the strategy depth is impressive.', 'helpfulYes': 20, 'helpfulNo': 1},
            # Client 2 reviews (6 total)
            {'productIndex': 1, 'user': client2_user, 'rating': 4, 'title': 'Great phone, minor issues', 'comment': 'Love the S Pen and display. The AI features are cool but sometimes glitchy. Still a fantastic device.', 'helpfulYes': 18, 'helpfulNo': 3},
            {'productIndex': 4, 'user': client2_user, 'rating': 4, 'title': 'Great but pricey', 'comment': 'Excellent sound quality and comfort. A bit expensive compared to competitors but worth it for the ANC.', 'helpfulYes': 14, 'helpfulNo': 4},
            {'productIndex': 13, 'user': client2_user, 'rating': 3, 'title': 'Nice dress, runs small', 'comment': 'Beautiful dress but sizing runs small. Order a size up. The fabric quality is excellent though.', 'helpfulYes': 8, 'helpfulNo': 5},
            {'productIndex': 16, 'user': client2_user, 'rating': 5, 'title': 'Perfect for daily practice', 'comment': 'Great grip, excellent cushioning, and the carrying strap is a nice touch. Eco-friendly material is a bonus.', 'helpfulYes': 16, 'helpfulNo': 2},
            {'productIndex': 25, 'user': client2_user, 'rating': 4, 'title': 'Beautiful colors, long wear', 'comment': 'The colors are vibrant and they last through a full workday. The moisturizing formula is a nice touch.', 'helpfulYes': 9, 'helpfulNo': 2},
            {'productIndex': 33, 'user': client2_user, 'rating': 4, 'title': 'Solid home gym addition', 'comment': 'Quick to change weights and the build quality is excellent. Saves so much space compared to a full dumbbell set.', 'helpfulYes': 10, 'helpfulNo': 2},
            # Client 3 reviews (5 total)
            {'productIndex': 4, 'user': client3_user, 'rating': 5, 'title': 'Best noise cancelling headphones', 'comment': 'The noise cancellation on the XM5 is unmatched. Super comfortable for long listening sessions.', 'helpfulYes': 27, 'helpfulNo': 2},
            {'productIndex': 11, 'user': client3_user, 'rating': 5, 'title': 'Best running shoe I have owned', 'comment': 'The Boost cushioning is like running on clouds. Great energy return and the Primeknit upper fits like a sock.', 'helpfulYes': 22, 'helpfulNo': 1},
            {'productIndex': 3, 'user': client3_user, 'rating': 4, 'title': 'Stunning OLED display', 'comment': 'The OLED screen is gorgeous. Performance is excellent for creative work. Battery life could be better.', 'helpfulYes': 12, 'helpfulNo': 3},
            {'productIndex': 22, 'user': client3_user, 'rating': 5, 'title': 'Essential for every developer', 'comment': 'Clear explanations, great examples. This book changed how I approach problem-solving in code.', 'helpfulYes': 15, 'helpfulNo': 1},
            {'productIndex': 31, 'user': client3_user, 'rating': 4, 'title': 'Great chair for long hours', 'comment': 'The lumbar support is excellent. Assembly took about 30 minutes. Very comfortable for 8+ hour work days.', 'helpfulYes': 13, 'helpfulNo': 3},
        ]

        for review in review_data:
            product = products[review['productIndex']]
            Review.objects.create(
                id=gen_id(), productId=product, userId=review['user'],
                rating=review['rating'], title=review['title'],
                comment=review.get('comment'),
                images=json.dumps([picsum_url(f'review-{product.slug}')]) if review['rating'] == 5 else '[]',
                isVerified=True, helpfulYes=review.get('helpfulYes', 0),
                helpfulNo=review.get('helpfulNo', 0), createdAt=now, updatedAt=now,
            )

        self.stdout.write(f'  Created {len(review_data)} reviews')

        # ==========================================
        # 14. WISHLISTS
        # ==========================================
        self.stdout.write('Creating wishlists...')

        # All users get wishlists
        for user in [admin_user, seller1_user, seller2_user, seller3_user, client1_user, client2_user, client3_user]:
            wishlist = Wishlist.objects.create(
                id=gen_id(), userId=user, createdAt=now, updatedAt=now,
            )

            # Add items for client users
            if user == client1_user:
                WishlistItem.objects.create(id=gen_id(), wishlistId=wishlist, productId=products[2], createdAt=now)
                WishlistItem.objects.create(id=gen_id(), wishlistId=wishlist, productId=products[5], createdAt=now)
                WishlistItem.objects.create(id=gen_id(), wishlistId=wishlist, productId=products[11], createdAt=now)
            elif user == client2_user:
                WishlistItem.objects.create(id=gen_id(), wishlistId=wishlist, productId=products[0], createdAt=now)
                WishlistItem.objects.create(id=gen_id(), wishlistId=wishlist, productId=products[19], createdAt=now)
            elif user == client3_user:
                WishlistItem.objects.create(id=gen_id(), wishlistId=wishlist, productId=products[10], createdAt=now)
                WishlistItem.objects.create(id=gen_id(), wishlistId=wishlist, productId=products[13], createdAt=now)
                WishlistItem.objects.create(id=gen_id(), wishlistId=wishlist, productId=products[14], createdAt=now)

        self.stdout.write('  Created 7 wishlists with items')

        # ==========================================
        # 15. CARTS
        # ==========================================
        self.stdout.write('Creating carts...')

        # All users get carts
        for user in [admin_user, seller1_user, seller2_user, seller3_user, client1_user, client2_user, client3_user]:
            cart = Cart.objects.create(
                id=gen_id(), userId=user, createdAt=now, updatedAt=now,
            )

            # Add items for client1
            if user == client1_user:
                CartItem.objects.create(
                    id=gen_id(), cartId=cart, productId=products[4],
                    quantity=1, createdAt=now, updatedAt=now,
                )
                nike_variants = [v for v in all_variants if v.productId_id == products[10].id]
                CartItem.objects.create(
                    id=gen_id(), cartId=cart, productId=products[10],
                    variantId=nike_variants[0] if nike_variants else None,
                    quantity=2, createdAt=now, updatedAt=now,
                )

        self.stdout.write('  Created 7 carts with items')

        # ==========================================
        # 16. ORDERS
        # ==========================================
        self.stdout.write('Creating orders...')

        # Client 1 order - DELIVERED
        address1_json = json.dumps({
            'firstName': 'Alice', 'lastName': 'Martin',
            'street': "15 Rue de l'Independance", 'city': 'Antananarivo',
            'state': 'Analamanga', 'zipCode': '101', 'country': 'Madagascar',
            'phone': '+261 34 12 345 67',
        })

        order1 = Order.objects.create(
            id=gen_id(), orderNumber='ORD-2024-001', userId=client1_user,
            status='DELIVERED', subtotal=7040000, shippingCost=15000,
            taxAmount=0, discountAmount=0, totalAmount=7055000,
            commissionTotal=704000, shippingAddress=address1_json,
            billingAddress=address1_json, trackingNumber='TRK-2024-ABC123',
            deliveredAt=now - (30 * 24 * 60 * 60 * 1000),
            createdAt=now - (45 * 24 * 60 * 60 * 1000), updatedAt=now,
        )

        OrderItem.objects.create(
            id=gen_id(), orderId=order1, productId=products[0],
            sellerId=seller1, productName=products[0].name,
            sku=products[0].sku, quantity=1, unitPrice=5450000,
            totalPrice=5450000, commission=545000, status='DELIVERED',
            createdAt=now - (45 * 24 * 60 * 60 * 1000),
        )
        OrderItem.objects.create(
            id=gen_id(), orderId=order1, productId=products[4],
            sellerId=seller1, productName=products[4].name,
            sku=products[4].sku, quantity=1, unitPrice=1590000,
            totalPrice=1590000, commission=159000, status='DELIVERED',
            createdAt=now - (45 * 24 * 60 * 60 * 1000),
        )

        Payment.objects.create(
            id=gen_id(), orderId=order1, amount=7055000,
            currency='MGA', status='COMPLETED', method='MVOLA',
            paidAt=now - (44 * 24 * 60 * 60 * 1000),
            createdAt=now - (44 * 24 * 60 * 60 * 1000), updatedAt=now,
        )

        # Client 2 order - PROCESSING
        address2_json = json.dumps({
            'firstName': 'Bob', 'lastName': 'Dupont',
            'street': '8 Boulevard Ratsimilaho', 'city': 'Toamasina',
            'state': 'Atsinanana', 'zipCode': '501', 'country': 'Madagascar',
            'phone': '+261 33 98 765 43',
        })

        order2 = Order.objects.create(
            id=gen_id(), orderNumber='ORD-2024-002', userId=client2_user,
            status='PROCESSING', subtotal=1540000, shippingCost=15000,
            taxAmount=0, discountAmount=0, totalAmount=1555000,
            commissionTotal=184800, shippingAddress=address2_json,
            notes='Please leave at the door',
            createdAt=now - (2 * 24 * 60 * 60 * 1000), updatedAt=now,
        )

        OrderItem.objects.create(
            id=gen_id(), orderId=order2, productId=products[10],
            sellerId=seller2, productName=products[10].name,
            sku=products[10].sku, quantity=1, unitPrice=725000,
            totalPrice=725000, commission=87000, status='PROCESSING',
            createdAt=now - (2 * 24 * 60 * 60 * 1000),
        )
        OrderItem.objects.create(
            id=gen_id(), orderId=order2, productId=products[16],
            sellerId=seller2, productName=products[16].name,
            sku=products[16].sku, quantity=1, unitPrice=225000,
            totalPrice=225000, commission=27000, status='PROCESSING',
            createdAt=now - (2 * 24 * 60 * 60 * 1000),
        )
        OrderItem.objects.create(
            id=gen_id(), orderId=order2, productId=products[17],
            sellerId=seller2, productName=products[17].name,
            sku=products[17].sku, quantity=1, unitPrice=205000,
            totalPrice=205000, commission=24600, status='PROCESSING',
            createdAt=now - (2 * 24 * 60 * 60 * 1000),
        )
        # Another item from seller2 to match subtotal
        OrderItem.objects.create(
            id=gen_id(), orderId=order2, productId=products[19],
            sellerId=seller2, productName=products[19].name,
            sku=products[19].sku, quantity=1, unitPrice=455000,
            totalPrice=455000, commission=54600, status='PROCESSING',
            createdAt=now - (2 * 24 * 60 * 60 * 1000),
        )

        Payment.objects.create(
            id=gen_id(), orderId=order2, amount=1555000,
            currency='MGA', status='COMPLETED', method='MVOLA',
            paidAt=now - (2 * 24 * 60 * 60 * 1000),
            createdAt=now - (2 * 24 * 60 * 60 * 1000), updatedAt=now,
        )

        self.stdout.write('  Created 2 orders with items and payments')

        # ==========================================
        # 17. NOTIFICATIONS
        # ==========================================
        self.stdout.write('Creating notifications...')

        hour_ms = 3600000

        # Client 1 notifications (5)
        client1_notifs = [
            {'title': 'Bienvenue sur MarketZone !', 'message': 'Merci de votre inscription. Decouvrez nos produits et commencez vos achats des maintenant !', 'type': 'SUCCESS', 'isRead': False, 'link': '/shop', 'offset': -1},
            {'title': 'Commande en attente de paiement', 'message': 'Votre commande ORD-2024-001 a ete passee avec succes. Veuillez effectuer le paiement via MVola.', 'type': 'WARNING', 'isRead': False, 'link': '/orders', 'offset': -3},
            {'title': 'Commande CONFIRMEE', 'message': 'Votre commande a ete confirmee par le vendeur TechZone. Elle est en cours de preparation.', 'type': 'ORDER', 'isRead': True, 'link': '/orders', 'offset': -24},
            {'title': 'Commande EXPEDIEE', 'message': 'Votre commande a ete expediee ! Vous la recevrez bientot.', 'type': 'SUCCESS', 'isRead': True, 'link': '/orders', 'offset': -48},
            {'title': 'Promotion : -20% sur les ecouteurs', 'message': 'TechZone offre 20% de reduction sur tous les ecouteurs cette semaine !', 'type': 'PROMO', 'isRead': False, 'link': '/search', 'offset': -6},
        ]

        for n in client1_notifs:
            Notification.objects.create(
                id=gen_id(), userId=client1_user, title=n['title'],
                message=n['message'], type=n['type'], isRead=n['isRead'],
                link=n.get('link'), createdAt=now + (n['offset'] * hour_ms),
            )

        # Client 2 notifications (5)
        client2_notifs = [
            {'title': 'Bienvenue sur MarketZone !', 'message': 'Merci de votre inscription. Decouvrez des milliers de produits aupres de vendeurs verifies.', 'type': 'SUCCESS', 'isRead': False, 'link': '/shop', 'offset': -2},
            {'title': 'Commande LIVREE', 'message': "Votre commande a ete livree avec succes ! N'hesitez pas a laisser un avis sur les produits.", 'type': 'SUCCESS', 'isRead': True, 'link': '/orders', 'offset': -72},
            {'title': 'Promotion : Soldes d\'ete', 'message': "Jusqu'a 50% de reduction sur la mode et les accessoires. Offre limitee !", 'type': 'PROMO', 'isRead': False, 'link': '/search', 'offset': -12},
            {'title': 'Price drop alert', 'message': 'An item in your wishlist has dropped in price. Check it out!', 'type': 'INFO', 'isRead': False, 'link': '/wishlist', 'offset': -8},
            {'title': 'Summer Sale is here!', 'message': 'Up to 15% off electronics. Limited time offer!', 'type': 'PROMO', 'isRead': False, 'link': '/shop?sale=summer', 'offset': -4},
        ]

        for n in client2_notifs:
            Notification.objects.create(
                id=gen_id(), userId=client2_user, title=n['title'],
                message=n['message'], type=n['type'], isRead=n['isRead'],
                link=n.get('link'), createdAt=now + (n['offset'] * hour_ms),
            )

        # Client 3 notifications (5)
        client3_notifs = [
            {'title': 'Bienvenue sur MarketZone !', 'message': 'Merci de votre inscription. Parcourez nos categories et trouvez les meilleurs produits.', 'type': 'SUCCESS', 'isRead': False, 'link': '/shop', 'offset': -4},
            {'title': 'Promotion : Soldes d\'ete', 'message': "Jusqu'a 50% de reduction sur la mode et les accessoires. Offre limitee !", 'type': 'PROMO', 'isRead': False, 'link': '/search', 'offset': -12},
            {'title': 'New products available', 'message': 'Check out the latest books and beauty products from HomeEssentials!', 'type': 'INFO', 'isRead': True, 'link': '/shop', 'offset': -24},
            {'title': 'Your review was helpful!', 'message': '18 people found your review of Sony WH-1000XM5 helpful.', 'type': 'INFO', 'isRead': True, 'link': '/reviews', 'offset': -36},
            {'title': 'Special offer for you', 'message': 'Use code SAVE50K for 50000 Ar off your next order over 500000 Ar!', 'type': 'PROMO', 'isRead': False, 'link': '/shop', 'offset': -6},
        ]

        for n in client3_notifs:
            Notification.objects.create(
                id=gen_id(), userId=client3_user, title=n['title'],
                message=n['message'], type=n['type'], isRead=n['isRead'],
                link=n.get('link'), createdAt=now + (n['offset'] * hour_ms),
            )

        notif_count = len(client1_notifs) + len(client2_notifs) + len(client3_notifs)
        self.stdout.write(f'  Created {notif_count} notifications')

        # ==========================================
        # DONE
        # ==========================================
        self.stdout.write(self.style.SUCCESS('Seed completed successfully!'))
        self.stdout.write('')
        self.stdout.write('Summary:')
        self.stdout.write('  Users: 7 (1 admin, 3 sellers, 3 clients)')
        self.stdout.write(f'  Categories: {len(category_data)}')
        self.stdout.write(f'  SubCategories: {len(sub_categories)}')
        self.stdout.write(f'  Brands: {len(brand_data)}')
        self.stdout.write('  Sellers: 3')
        self.stdout.write(f'  Products: {len(products)}')
        self.stdout.write(f'  Product Variants: {len(all_variants)}')
        self.stdout.write(f'  Inventory Records: {inventory_count}')
        self.stdout.write('  Shipping Methods: 3')
        self.stdout.write('  Promotions: 3')
        self.stdout.write('  Coupons: 3')
        self.stdout.write('  Addresses: 4')
        self.stdout.write(f'  Reviews: {len(review_data)}')
        self.stdout.write('  Wishlists: 7')
        self.stdout.write('  Carts: 7')
        self.stdout.write('  Orders: 2')
        self.stdout.write(f'  Notifications: {notif_count}')
