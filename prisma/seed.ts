import { db } from '../src/lib/db'
import bcrypt from 'bcryptjs'

const ADMIN_HASH = bcrypt.hashSync('admin123', 10)
const SELLER_HASH = bcrypt.hashSync('seller123', 10)
const CLIENT_HASH = bcrypt.hashSync('client123', 10)

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
}

function picsumUrl(seed: string, width = 400, height = 400): string {
  return `https://picsum.photos/seed/${seed}/${width}/${height}`
}

async function main() {
  console.log('🌱 Seeding database...')

  // ==========================================
  // CLEAN UP - Delete in reverse dependency order
  // ==========================================
  console.log('🧹 Cleaning existing data...')

  await db.supportMessage.deleteMany()
  await db.supportTicket.deleteMany()
  await db.activityLog.deleteMany()
  await db.transaction.deleteMany()
  await db.payment.deleteMany()
  await db.orderItem.deleteMany()
  await db.order.deleteMany()
  await db.cartItem.deleteMany()
  await db.cart.deleteMany()
  await db.wishlistItem.deleteMany()
  await db.wishlist.deleteMany()
  await db.productComparison.deleteMany()
  await db.notification.deleteMany()
  await db.review.deleteMany()
  await db.inventory.deleteMany()
  await db.productVariant.deleteMany()
  await db.product.deleteMany()
  await db.promotion.deleteMany()
  await db.coupon.deleteMany()
  await db.shippingMethod.deleteMany()
  await db.address.deleteMany()
  await db.seller.deleteMany()
  await db.brand.deleteMany()
  await db.subCategory.deleteMany()
  await db.category.deleteMany()
  await db.session.deleteMany()
  await db.account.deleteMany()
  await db.verificationToken.deleteMany()
  await db.user.deleteMany()

  console.log('✅ Cleaned existing data')

  // ==========================================
  // 1. USERS
  // ==========================================
  console.log('👤 Creating users...')

  const adminUser = await db.user.create({
    data: {
      email: 'admin@marketplace.com',
      name: 'Admin User',
      password: ADMIN_HASH,
      role: 'ADMIN',
      emailVerified: new Date(),
      isActive: true,
    },
  })

  const seller1User = await db.user.create({
    data: {
      email: 'seller1@shop.com',
      name: 'John Tech',
      password: SELLER_HASH,
      role: 'SELLER',
      emailVerified: new Date(),
      isActive: true,
    },
  })

  const seller2User = await db.user.create({
    data: {
      email: 'seller2@shop.com',
      name: 'Marie Fashion',
      password: SELLER_HASH,
      role: 'SELLER',
      emailVerified: new Date(),
      isActive: true,
    },
  })

  const seller3User = await db.user.create({
    data: {
      email: 'seller3@shop.com',
      name: 'Pierre Maison',
      password: SELLER_HASH,
      role: 'SELLER',
      emailVerified: new Date(),
      isActive: true,
    },
  })

  const client1User = await db.user.create({
    data: {
      email: 'client1@test.com',
      name: 'Alice Martin',
      password: CLIENT_HASH,
      role: 'CLIENT',
      emailVerified: new Date(),
      isActive: true,
    },
  })

  const client2User = await db.user.create({
    data: {
      email: 'client2@test.com',
      name: 'Bob Dupont',
      password: CLIENT_HASH,
      role: 'CLIENT',
      emailVerified: new Date(),
      isActive: true,
    },
  })

  const client3User = await db.user.create({
    data: {
      email: 'client3@test.com',
      name: 'Claire Bernard',
      password: CLIENT_HASH,
      role: 'CLIENT',
      emailVerified: new Date(),
      isActive: true,
    },
  })

  console.log(`  Created 7 users`)

  // ==========================================
  // 2. CATEGORIES
  // ==========================================
  console.log('📁 Creating categories...')

  const categoryData = [
    { name: 'Electronics', icon: '💻', description: 'Latest gadgets and electronic devices' },
    { name: 'Fashion', icon: '👗', description: 'Clothing, shoes, and accessories' },
    { name: 'Home & Garden', icon: '🏠', description: 'Furniture, decor, and garden supplies' },
    { name: 'Sports', icon: '⚽', description: 'Sports equipment and activewear' },
    { name: 'Books', icon: '📚', description: 'Books, ebooks, and audiobooks' },
    { name: 'Beauty', icon: '💄', description: 'Skincare, makeup, and beauty products' },
    { name: 'Toys', icon: '🧸', description: 'Toys, games, and hobbies' },
    { name: 'Automotive', icon: '🚗', description: 'Car parts, accessories, and tools' },
  ]

  const categories: Record<string, Awaited<ReturnType<typeof db.category.create>>> = {}
  for (let i = 0; i < categoryData.length; i++) {
    const cat = categoryData[i]
    categories[cat.name] = await db.category.create({
      data: {
        name: cat.name,
        slug: slugify(cat.name),
        description: cat.description,
        icon: cat.icon,
        isActive: true,
        sortOrder: i,
      },
    })
  }

  console.log(`  Created ${categoryData.length} categories`)

  // ==========================================
  // 3. SUBCATEGORIES
  // ==========================================
  console.log('📂 Creating subcategories...')

  const subCategoryData: Record<string, Array<{ name: string; description: string }>> = {
    'Electronics': [
      { name: 'Smartphones', description: 'Mobile phones and accessories' },
      { name: 'Laptops', description: 'Laptop computers and notebooks' },
      { name: 'Headphones', description: 'Over-ear, on-ear, and in-ear headphones' },
    ],
    'Fashion': [
      { name: "Men's Clothing", description: 'Shirts, pants, and outerwear for men' },
      { name: "Women's Clothing", description: 'Dresses, tops, and outerwear for women' },
      { name: 'Shoes', description: 'Footwear for all occasions' },
    ],
    'Home & Garden': [
      { name: 'Furniture', description: 'Chairs, tables, and storage solutions' },
      { name: 'Kitchen', description: 'Kitchen appliances and cookware' },
      { name: 'Decor', description: 'Wall art, candles, and decorative items' },
    ],
    'Sports': [
      { name: 'Fitness', description: 'Gym equipment and workout gear' },
      { name: 'Outdoor', description: 'Camping, hiking, and outdoor gear' },
      { name: 'Team Sports', description: 'Equipment for team sports' },
    ],
    'Books': [
      { name: 'Fiction', description: 'Novels, short stories, and poetry' },
      { name: 'Non-Fiction', description: 'Biographies, self-help, and educational' },
      { name: "Children's Books", description: 'Picture books and young readers' },
    ],
    'Beauty': [
      { name: 'Skincare', description: 'Moisturizers, serums, and treatments' },
      { name: 'Makeup', description: 'Foundation, lipstick, and eye makeup' },
      { name: 'Fragrances', description: 'Perfumes and colognes' },
    ],
    'Toys': [
      { name: 'Board Games', description: 'Family and strategy board games' },
      { name: 'Action Figures', description: 'Collectible figures and playsets' },
      { name: 'Building Sets', description: 'LEGO and construction toys' },
    ],
    'Automotive': [
      { name: 'Car Parts', description: 'Replacement parts and components' },
      { name: 'Accessories', description: 'Interior and exterior car accessories' },
      { name: 'Tools', description: 'Automotive tools and equipment' },
    ],
  }

  const subCategories: Record<string, Awaited<ReturnType<typeof db.subCategory.create>>> = {}
  for (const [catName, subs] of Object.entries(subCategoryData)) {
    for (let i = 0; i < subs.length; i++) {
      const sub = subs[i]
      const key = `${catName}-${sub.name}`
      subCategories[key] = await db.subCategory.create({
        data: {
          name: sub.name,
          slug: slugify(sub.name),
          description: sub.description,
          isActive: true,
          sortOrder: i,
          categoryId: categories[catName].id,
        },
      })
    }
  }

  console.log(`  Created ${Object.keys(subCategories).length} subcategories`)

  // ==========================================
  // 4. BRANDS
  // ==========================================
  console.log('🏷️ Creating brands...')

  const brandData = [
    { name: 'Apple', description: 'Innovative technology and consumer electronics' },
    { name: 'Samsung', description: 'Global leader in electronics and technology' },
    { name: 'Nike', description: 'World-renowned athletic apparel and footwear' },
    { name: 'Adidas', description: 'Sportswear and lifestyle brand' },
    { name: 'Sony', description: 'Entertainment and electronics pioneer' },
    { name: 'LG', description: 'Home appliances and electronics' },
    { name: 'HP', description: 'Computing and printing solutions' },
    { name: 'Dell', description: 'Computer technology and solutions' },
    { name: 'Bosch', description: 'Engineering and electronics company' },
    { name: 'Philips', description: 'Health technology and consumer lifestyle' },
    { name: 'LEGO', description: 'Iconic building toys and construction sets' },
    { name: "L'Oreal", description: 'Global leader in beauty and cosmetics' },
    { name: 'Hasbro', description: 'Toy and board game manufacturer' },
    { name: 'Castrol', description: 'Automotive lubricants and accessories' },
    { name: 'Penguin', description: 'Renowned book publishing house' },
  ]

  const brands: Record<string, Awaited<ReturnType<typeof db.brand.create>>> = {}
  for (const brand of brandData) {
    brands[brand.name] = await db.brand.create({
      data: {
        name: brand.name,
        slug: slugify(brand.name),
        description: brand.description,
        isActive: true,
      },
    })
  }

  console.log(`  Created ${brandData.length} brands`)

  // ==========================================
  // 5. SELLERS
  // ==========================================
  console.log('🏪 Creating sellers...')

  const seller1 = await db.seller.create({
    data: {
      userId: seller1User.id,
      shopName: 'TechZone',
      shopSlug: 'techzone',
      shopDescription:
        'Your one-stop shop for the latest electronics and tech gadgets. We offer premium products from top brands with fast shipping and excellent customer service.',
      shopLogo: picsumUrl('techzone-logo', 200, 200),
      shopBanner: picsumUrl('techzone-banner', 1200, 400),
      commission: 10.0,
      isApproved: true,
      isFeatured: true,
      rating: 4.8,
      totalSales: 1250,
      bankInfo: JSON.stringify({ bank: 'Bank A', account: '****1234' }),
    },
  })

  const seller2 = await db.seller.create({
    data: {
      userId: seller2User.id,
      shopName: 'FashionHub',
      shopSlug: 'fashionhub',
      shopDescription:
        'Discover the latest trends in fashion and lifestyle. From casual wear to premium brands, we have everything you need to look your best.',
      shopLogo: picsumUrl('fashionhub-logo', 200, 200),
      shopBanner: picsumUrl('fashionhub-banner', 1200, 400),
      commission: 12.0,
      isApproved: true,
      isFeatured: true,
      rating: 4.6,
      totalSales: 890,
      bankInfo: JSON.stringify({ bank: 'Bank B', account: '****5678' }),
    },
  })

  const seller3 = await db.seller.create({
    data: {
      userId: seller3User.id,
      shopName: 'HomeEssentials',
      shopSlug: 'homeessentials',
      shopDescription:
        'Your destination for home, garden, beauty, and books. We curate quality products for everyday living, from kitchen essentials to best-selling reads.',
      shopLogo: picsumUrl('homeessentials-logo', 200, 200),
      shopBanner: picsumUrl('homeessentials-banner', 1200, 400),
      commission: 11.0,
      isApproved: true,
      isFeatured: true,
      rating: 4.5,
      totalSales: 650,
      bankInfo: JSON.stringify({ bank: 'Bank C', account: '****9012' }),
    },
  })

  console.log(`  Created 3 sellers`)

  // ==========================================
  // 6. PRODUCTS
  // ==========================================
  console.log('📦 Creating products...')

  const productSeeds = [
    // Electronics - Seller 1 (TechZone)
    {
      name: 'iPhone 15 Pro Max',
      description: 'The most powerful iPhone ever with A17 Pro chip, titanium design, and advanced camera system. Capture stunning photos and videos with the 48MP main camera.',
      shortDesc: 'Apple iPhone 15 Pro Max 256GB',
      sku: 'TZ-IPH15PM-256',
      price: 5450000,
      comparePrice: 5900000,
      costPrice: 2725000,
      category: 'Electronics',
      subCategory: 'Smartphones',
      brand: 'Apple',
      seller: seller1,
      isFeatured: true,
      weight: 0.221,
      tags: ['iphone', 'apple', 'smartphone', '5g', 'pro'],
      rating: 4.8,
      reviewCount: 312,
      viewCount: 8920,
      salesCount: 342,
    },
    {
      name: 'Samsung Galaxy S24 Ultra',
      description: 'Experience the future with Galaxy AI. The S24 Ultra features a stunning 6.8" Dynamic AMOLED display, S Pen, and a powerful 200MP camera.',
      shortDesc: 'Samsung Galaxy S24 Ultra 512GB',
      sku: 'TZ-SGS24U-512',
      price: 5900000,
      comparePrice: 6400000,
      costPrice: 2950000,
      category: 'Electronics',
      subCategory: 'Smartphones',
      brand: 'Samsung',
      seller: seller1,
      isFeatured: true,
      weight: 0.232,
      tags: ['samsung', 'galaxy', 'smartphone', '5g', 's-pen'],
      rating: 4.7,
      reviewCount: 234,
      viewCount: 7650,
      salesCount: 289,
    },
    {
      name: 'MacBook Pro 16" M3 Max',
      description: 'Supercharged by M3 Max. The MacBook Pro delivers unprecedented performance with up to 22 hours of battery life. Perfect for professionals and creatives.',
      shortDesc: 'Apple MacBook Pro 16" M3 Max',
      sku: 'TZ-MBP16M3-1TB',
      price: 15900000,
      costPrice: 7950000,
      category: 'Electronics',
      subCategory: 'Laptops',
      brand: 'Apple',
      seller: seller1,
      isFeatured: true,
      weight: 2.14,
      tags: ['macbook', 'apple', 'laptop', 'm3', 'professional'],
      rating: 4.9,
      reviewCount: 189,
      viewCount: 5430,
      salesCount: 156,
    },
    {
      name: 'Dell XPS 15',
      description: 'Premium ultrabook with stunning 15.6" OLED display, Intel Core i9 processor, and NVIDIA RTX 4070 graphics. Designed for creators and professionals.',
      shortDesc: 'Dell XPS 15 OLED i9/RTX4070',
      sku: 'TZ-XPS15-I9',
      price: 10000000,
      comparePrice: 11300000,
      costPrice: 5000000,
      category: 'Electronics',
      subCategory: 'Laptops',
      brand: 'Dell',
      seller: seller1,
      isFeatured: false,
      weight: 1.86,
      tags: ['dell', 'xps', 'laptop', 'oled', 'ultrabook'],
      rating: 4.5,
      reviewCount: 127,
      viewCount: 3420,
      salesCount: 89,
    },
    {
      name: 'Sony WH-1000XM5',
      description: 'Industry-leading noise cancellation with Auto NC Optimizer. Crystal clear hands-free calling with 4 beamforming microphones. Up to 30 hours of battery life.',
      shortDesc: 'Sony WH-1000XM5 Wireless Headphones',
      sku: 'TZ-SNYXM5-BLK',
      price: 1590000,
      comparePrice: 1800000,
      costPrice: 795000,
      category: 'Electronics',
      subCategory: 'Headphones',
      brand: 'Sony',
      seller: seller1,
      isFeatured: true,
      weight: 0.25,
      tags: ['sony', 'headphones', 'noise-cancelling', 'wireless', 'bluetooth'],
      rating: 4.8,
      reviewCount: 456,
      viewCount: 12340,
      salesCount: 567,
    },
    {
      name: 'HP Spectre x360 14',
      description: 'Elegant 2-in-1 convertible laptop with Intel Evo platform, 14" OLED touch display, and all-day battery life. Perfect for on-the-go professionals.',
      shortDesc: 'HP Spectre x360 14" OLED',
      sku: 'TZ-HPSPX360-14',
      price: 7250000,
      costPrice: 3625000,
      category: 'Electronics',
      subCategory: 'Laptops',
      brand: 'HP',
      seller: seller1,
      isFeatured: false,
      weight: 1.34,
      tags: ['hp', 'spectre', 'laptop', '2-in-1', 'convertible'],
      rating: 4.3,
      reviewCount: 89,
      viewCount: 2180,
      salesCount: 67,
    },
    {
      name: 'Samsung Galaxy Buds2 Pro',
      description: 'Hi-Fi sound with 24-bit audio processing. Intelligent ANC with 3 microphones. IPX7 water resistant for active lifestyles.',
      shortDesc: 'Samsung Galaxy Buds2 Pro',
      sku: 'TZ-SGBUDS2P',
      price: 820000,
      comparePrice: 1050000,
      costPrice: 410000,
      category: 'Electronics',
      subCategory: 'Headphones',
      brand: 'Samsung',
      seller: seller1,
      isFeatured: false,
      weight: 0.03,
      tags: ['samsung', 'earbuds', 'wireless', 'anc', 'bluetooth'],
      rating: 4.4,
      reviewCount: 198,
      viewCount: 4560,
      salesCount: 134,
    },
    {
      name: 'LG Gram 17',
      description: 'The lightest 17" laptop at just 1.35kg. Full HD IPS display, Intel Core i7, and an incredible 20-hour battery life.',
      shortDesc: 'LG Gram 17" Ultra-Light Laptop',
      sku: 'TZ-LGG17-I7',
      price: 6800000,
      costPrice: 3400000,
      category: 'Electronics',
      subCategory: 'Laptops',
      brand: 'LG',
      seller: seller1,
      isFeatured: false,
      weight: 1.35,
      tags: ['lg', 'gram', 'laptop', 'ultralight', '17-inch'],
      rating: 4.2,
      reviewCount: 56,
      viewCount: 1580,
      salesCount: 42,
    },
    {
      name: 'Bosch Power Drill Set',
      description: 'Professional-grade cordless drill with 2-speed gearbox, electronic cell protection, and LED light. Includes 50-piece accessory set.',
      shortDesc: 'Bosch Professional 18V Drill Set',
      sku: 'TZ-BSCH-DRILL',
      price: 680000,
      comparePrice: 860000,
      costPrice: 340000,
      category: 'Automotive',
      subCategory: 'Tools',
      brand: 'Bosch',
      seller: seller1,
      isFeatured: false,
      weight: 2.5,
      tags: ['bosch', 'drill', 'power-tools', 'cordless', 'professional'],
      rating: 4.5,
      reviewCount: 167,
      viewCount: 3890,
      salesCount: 112,
    },
    {
      name: 'Philips Hue Starter Kit',
      description: 'Smart lighting starter kit with 3 color-changing bulbs and Hue Bridge. Control with voice, app, or automations. Works with Alexa and Google Home.',
      shortDesc: 'Philips Hue Smart Light Starter Kit',
      sku: 'TZ-PHUE-START',
      price: 410000,
      costPrice: 205000,
      category: 'Home & Garden',
      subCategory: 'Decor',
      brand: 'Philips',
      seller: seller1,
      isFeatured: false,
      weight: 0.6,
      tags: ['philips', 'hue', 'smart-home', 'lighting', 'iot'],
      rating: 4.6,
      reviewCount: 203,
      viewCount: 5670,
      salesCount: 178,
    },
    // Fashion - Seller 2 (FashionHub)
    {
      name: 'Nike Air Max 270',
      description: 'The Nike Air Max 270 features Nike\'s biggest heel Air unit yet for a super soft ride that feels as impossible as it looks. Visible Max Air unit delivers maximum cushioning.',
      shortDesc: 'Nike Air Max 270 Running Shoes',
      sku: 'FH-NKAM270-BLK',
      price: 725000,
      comparePrice: 860000,
      costPrice: 362500,
      category: 'Fashion',
      subCategory: 'Shoes',
      brand: 'Nike',
      seller: seller2,
      isFeatured: true,
      weight: 0.35,
      tags: ['nike', 'air-max', 'running', 'shoes', 'sneakers'],
      rating: 4.5,
      reviewCount: 278,
      viewCount: 6780,
      salesCount: 234,
    },
    {
      name: 'Adidas Ultraboost 23',
      description: 'Energy-returning Boost cushioning combined with a Primeknit+ upper makes the Ultraboost 23 our most responsive running shoe yet. Made with Parley Ocean Plastic.',
      shortDesc: 'Adidas Ultraboost 23 Running Shoes',
      sku: 'FH-ADUB23-WHT',
      price: 860000,
      costPrice: 430000,
      category: 'Fashion',
      subCategory: 'Shoes',
      brand: 'Adidas',
      seller: seller2,
      isFeatured: true,
      weight: 0.32,
      tags: ['adidas', 'ultraboost', 'running', 'shoes', 'sustainable'],
      rating: 4.7,
      reviewCount: 345,
      viewCount: 8920,
      salesCount: 267,
    },
    {
      name: 'Classic Denim Jacket',
      description: 'Timeless denim jacket crafted from premium cotton. Features classic button closure, chest pockets, and adjustable waist tabs. A wardrobe essential.',
      shortDesc: "Men's Classic Denim Jacket",
      sku: 'FH-DNMJKT-M-BLU',
      price: 410000,
      comparePrice: 545000,
      costPrice: 205000,
      category: 'Fashion',
      subCategory: "Men's Clothing",
      brand: 'Nike',
      seller: seller2,
      isFeatured: false,
      weight: 0.7,
      tags: ['denim', 'jacket', 'casual', 'mens', 'classic'],
      rating: 4.2,
      reviewCount: 89,
      viewCount: 2340,
      salesCount: 78,
    },
    {
      name: 'Floral Summer Dress',
      description: 'Elegant floral print summer dress in soft flowing fabric. Features a flattering V-neckline, adjustable waist tie, and side pockets. Perfect for warm days.',
      shortDesc: "Women's Floral Summer Dress",
      sku: 'FH-FLDRS-W-MLT',
      price: 320000,
      costPrice: 160000,
      category: 'Fashion',
      subCategory: "Women's Clothing",
      brand: 'Adidas',
      seller: seller2,
      isFeatured: true,
      weight: 0.25,
      tags: ['dress', 'floral', 'summer', 'womens', 'casual'],
      rating: 4.0,
      reviewCount: 67,
      viewCount: 1890,
      salesCount: 56,
    },
    {
      name: 'Premium Wool Overcoat',
      description: 'Luxurious wool blend overcoat with a tailored fit. Features notched lapels, double-breasted closure, and interior pockets. A sophisticated addition to any wardrobe.',
      shortDesc: "Women's Premium Wool Overcoat",
      sku: 'FH-WLCOAT-W-CAM',
      price: 1135000,
      comparePrice: 1500000,
      costPrice: 567500,
      category: 'Fashion',
      subCategory: "Women's Clothing",
      brand: 'Nike',
      seller: seller2,
      isFeatured: false,
      weight: 1.2,
      tags: ['overcoat', 'wool', 'premium', 'womens', 'winter'],
      rating: 4.3,
      reviewCount: 45,
      viewCount: 1230,
      salesCount: 34,
    },
    {
      name: 'Athletic Performance T-Shirt',
      description: 'High-performance moisture-wicking t-shirt designed for intense workouts. Features Dri-FIT technology, raglan sleeves, and reflective details.',
      shortDesc: "Men's Athletic Performance T-Shirt",
      sku: 'FH-ATHTSHIRT-M',
      price: 180000,
      costPrice: 90000,
      category: 'Fashion',
      subCategory: "Men's Clothing",
      brand: 'Nike',
      seller: seller2,
      isFeatured: false,
      weight: 0.15,
      tags: ['t-shirt', 'athletic', 'dri-fit', 'mens', 'workout'],
      rating: 4.4,
      reviewCount: 156,
      viewCount: 4560,
      salesCount: 189,
    },
    {
      name: 'Yoga Mat Premium',
      description: 'Extra thick 6mm yoga mat with non-slip surface on both sides. Made from eco-friendly TPE material. Includes carrying strap.',
      shortDesc: 'Premium Non-Slip Yoga Mat',
      sku: 'FH-YOGAMAT-GRN',
      price: 225000,
      comparePrice: 320000,
      costPrice: 112500,
      category: 'Sports',
      subCategory: 'Fitness',
      brand: 'Adidas',
      seller: seller2,
      isFeatured: false,
      weight: 1.5,
      tags: ['yoga', 'mat', 'fitness', 'eco-friendly', 'non-slip'],
      rating: 4.6,
      reviewCount: 234,
      viewCount: 5670,
      salesCount: 145,
    },
    {
      name: 'Running Performance Shorts',
      description: 'Lightweight running shorts with built-in briefs and moisture management. Features zippered side pockets and reflective logo.',
      shortDesc: "Women's Running Performance Shorts",
      sku: 'FH-RUNSHRT-W',
      price: 205000,
      costPrice: 102500,
      category: 'Sports',
      subCategory: 'Fitness',
      brand: 'Adidas',
      seller: seller2,
      isFeatured: false,
      weight: 0.12,
      tags: ['shorts', 'running', 'womens', 'athletic', 'lightweight'],
      rating: 4.3,
      reviewCount: 112,
      viewCount: 2890,
      salesCount: 98,
    },
    {
      name: 'Camping Tent 4-Person',
      description: 'Spacious 4-person dome tent with weather-resistant design. Easy setup with fiberglass poles, mesh ventilation, and included rainfly.',
      shortDesc: '4-Person Camping Dome Tent',
      sku: 'FH-CMPGTNT-4P',
      price: 590000,
      costPrice: 295000,
      category: 'Sports',
      subCategory: 'Outdoor',
      brand: 'Adidas',
      seller: seller2,
      isFeatured: false,
      weight: 4.5,
      tags: ['camping', 'tent', 'outdoor', '4-person', 'waterproof'],
      rating: 4.1,
      reviewCount: 78,
      viewCount: 2340,
      salesCount: 56,
    },
    {
      name: 'Luxury Skincare Set',
      description: 'Complete skincare routine in one set: cleanser, toner, serum, moisturizer, and eye cream. Formulated with hyaluronic acid and vitamin C for radiant skin.',
      shortDesc: '5-Piece Luxury Skincare Gift Set',
      sku: 'FH-SKINSET-5PC',
      price: 455000,
      comparePrice: 635000,
      costPrice: 227500,
      category: 'Beauty',
      subCategory: 'Skincare',
      brand: "L'Oreal",
      seller: seller2,
      isFeatured: true,
      weight: 0.8,
      tags: ['skincare', 'beauty', 'gift-set', 'hyaluronic-acid', 'vitamin-c'],
      rating: 4.7,
      reviewCount: 312,
      viewCount: 7890,
      salesCount: 234,
    },
    {
      name: 'LEGO Architecture Skyline',
      description: 'Build iconic city skylines with this detailed LEGO Architecture set. Features famous landmarks and a decorative nameplate. Perfect for display.',
      shortDesc: 'LEGO Architecture Skyline Collection',
      sku: 'FH-LEGARCH-SKY',
      price: 365000,
      costPrice: 182500,
      category: 'Toys',
      subCategory: 'Building Sets',
      brand: 'LEGO',
      seller: seller2,
      isFeatured: false,
      weight: 1.2,
      tags: ['lego', 'architecture', 'building', 'display', 'collectible'],
      rating: 4.6,
      reviewCount: 145,
      viewCount: 3450,
      salesCount: 89,
    },
    {
      name: 'Wireless Charging Pad',
      description: 'Universal Qi wireless charging pad with 15W fast charging. Compatible with all Qi-enabled devices. Slim design with LED indicator.',
      shortDesc: '15W Fast Wireless Charging Pad',
      sku: 'TZ-WCHRG-15W',
      price: 135000,
      comparePrice: 180000,
      costPrice: 67500,
      category: 'Electronics',
      subCategory: 'Smartphones',
      brand: 'Samsung',
      seller: seller1,
      isFeatured: false,
      weight: 0.1,
      tags: ['wireless', 'charger', 'qi', 'fast-charging', 'universal'],
      rating: 4.1,
      reviewCount: 234,
      viewCount: 5670,
      salesCount: 178,
    },
    // Books - Seller 3 (HomeEssentials)
    {
      name: 'The Art of Programming',
      description: 'A comprehensive guide to modern programming practices. Covers algorithms, data structures, design patterns, and best practices used by top software engineers worldwide.',
      shortDesc: 'The Art of Programming - Complete Guide',
      sku: 'HE-ARTPROG-BK',
      price: 225000,
      comparePrice: 275000,
      costPrice: 112500,
      category: 'Books',
      subCategory: 'Non-Fiction',
      brand: 'Penguin',
      seller: seller3,
      isFeatured: true,
      weight: 0.65,
      tags: ['programming', 'computer-science', 'algorithms', 'education', 'textbook'],
      rating: 4.8,
      reviewCount: 89,
      viewCount: 2340,
      salesCount: 156,
    },
    {
      name: 'World History Encyclopedia',
      description: 'Explore the fascinating journey of human civilization from ancient times to the modern era. Richly illustrated with maps, timelines, and expert commentary.',
      shortDesc: 'World History Encyclopedia - Illustrated',
      sku: 'HE-WLDHIST-BK',
      price: 180000,
      comparePrice: 225000,
      costPrice: 90000,
      category: 'Books',
      subCategory: 'Non-Fiction',
      brand: 'Penguin',
      seller: seller3,
      isFeatured: false,
      weight: 1.2,
      tags: ['history', 'encyclopedia', 'reference', 'education', 'illustrated'],
      rating: 4.6,
      reviewCount: 56,
      viewCount: 1230,
      salesCount: 78,
    },
    {
      name: "Children's Adventure Stories",
      description: 'A delightful collection of adventure stories for young readers. Features brave heroes, magical worlds, and important life lessons. Perfect for ages 6-12.',
      shortDesc: "Children's Adventure Stories Collection",
      sku: 'HE-CHLDAVT-BK',
      price: 115000,
      costPrice: 57500,
      category: 'Books',
      subCategory: "Children's Books",
      brand: 'Penguin',
      seller: seller3,
      isFeatured: false,
      weight: 0.45,
      tags: ['children', 'adventure', 'stories', 'kids', 'illustrated'],
      rating: 4.4,
      reviewCount: 127,
      viewCount: 3450,
      salesCount: 189,
    },
    // Beauty - Seller 3 (HomeEssentials)
    {
      name: 'Long-Lasting Lipstick Collection',
      description: 'Set of 6 vibrant, long-wearing lipsticks with moisturizing formula. Smudge-proof for up to 12 hours. Enriched with vitamin E and shea butter for comfortable all-day wear.',
      shortDesc: '6-Piece Long-Lasting Lipstick Set',
      sku: 'HE-LIPSTCK-6PC',
      price: 135000,
      comparePrice: 180000,
      costPrice: 67500,
      category: 'Beauty',
      subCategory: 'Makeup',
      brand: "L'Oreal",
      seller: seller3,
      isFeatured: false,
      weight: 0.15,
      tags: ['lipstick', 'makeup', 'long-lasting', 'beauty', 'collection'],
      rating: 4.5,
      reviewCount: 198,
      viewCount: 5670,
      salesCount: 167,
    },
    {
      name: 'Premium Cologne Noir',
      description: 'An intense, sophisticated fragrance with notes of bergamot, black pepper, and leather. Long-lasting 8-hour performance in an elegant 100ml glass bottle.',
      shortDesc: 'Premium Cologne Noir 100ml',
      sku: 'HE-COLGNOIR-100',
      price: 365000,
      comparePrice: 455000,
      costPrice: 182500,
      category: 'Beauty',
      subCategory: 'Fragrances',
      brand: "L'Oreal",
      seller: seller3,
      isFeatured: true,
      weight: 0.25,
      tags: ['cologne', 'fragrance', 'premium', 'men', 'long-lasting'],
      rating: 4.3,
      reviewCount: 89,
      viewCount: 2340,
      salesCount: 67,
    },
    // Toys - Seller 3 (HomeEssentials)
    {
      name: 'RC Racing Car Pro',
      description: 'High-speed remote control racing car with 2.4GHz controller. Reaches speeds up to 30km/h with responsive steering and durable shock-absorbing chassis.',
      shortDesc: 'RC Racing Car Pro 2.4GHz',
      sku: 'HE-RCRACE-PRO',
      price: 275000,
      comparePrice: 340000,
      costPrice: 137500,
      category: 'Toys',
      subCategory: 'Action Figures',
      brand: 'Hasbro',
      seller: seller3,
      isFeatured: false,
      weight: 0.9,
      tags: ['rc', 'racing', 'remote-control', 'car', 'toy'],
      rating: 4.2,
      reviewCount: 67,
      viewCount: 1890,
      salesCount: 45,
    },
    {
      name: 'Strategy Board Game Deluxe',
      description: 'Award-winning strategy board game for 2-6 players. Features premium wooden pieces, detailed game board, and 200+ action cards. Average playtime 90 minutes.',
      shortDesc: 'Deluxe Strategy Board Game',
      sku: 'HE-BRDGME-DLX',
      price: 160000,
      comparePrice: 205000,
      costPrice: 80000,
      category: 'Toys',
      subCategory: 'Board Games',
      brand: 'Hasbro',
      seller: seller3,
      isFeatured: true,
      weight: 1.1,
      tags: ['board-game', 'strategy', 'family', 'deluxe', 'wooden'],
      rating: 4.7,
      reviewCount: 156,
      viewCount: 3780,
      salesCount: 112,
    },
    // Automotive - Seller 3 (HomeEssentials)
    {
      name: 'Car Phone Mount Ultra',
      description: 'Universal car phone mount with 360-degree rotation and one-hand operation. Strong suction cup and adjustable clamp fits all phone sizes. Air vent and dashboard mount options.',
      shortDesc: 'Ultra-Grip Car Phone Mount',
      sku: 'HE-CRPHNMNT-UL',
      price: 115000,
      comparePrice: 160000,
      costPrice: 57500,
      category: 'Automotive',
      subCategory: 'Accessories',
      brand: 'Castrol',
      seller: seller3,
      isFeatured: false,
      weight: 0.15,
      tags: ['car', 'phone-mount', 'dashboard', 'universal', 'hands-free'],
      rating: 4.1,
      reviewCount: 234,
      viewCount: 5670,
      salesCount: 178,
    },
    {
      name: 'LED Headlight Conversion Kit',
      description: 'H4 LED headlight conversion kit with 8000 lumens per pair. 6000K white light, IP68 waterproof, and 50,000-hour lifespan. Plug-and-play installation.',
      shortDesc: 'H4 LED Headlight Conversion Kit 8000LM',
      sku: 'HE-LEDHL-H4',
      price: 320000,
      comparePrice: 410000,
      costPrice: 160000,
      category: 'Automotive',
      subCategory: 'Car Parts',
      brand: 'Castrol',
      seller: seller3,
      isFeatured: false,
      weight: 0.35,
      tags: ['led', 'headlight', 'conversion', 'h4', 'automotive'],
      rating: 4.4,
      reviewCount: 89,
      viewCount: 2340,
      salesCount: 56,
    },
    // Home & Garden - Seller 3 (HomeEssentials)
    {
      name: 'Ergonomic Office Chair',
      description: 'Premium ergonomic office chair with adjustable lumbar support, breathable mesh back, and 4D armrests. Supports up to 150kg with smooth-rolling casters.',
      shortDesc: 'Ergonomic Mesh Office Chair',
      sku: 'HE-ERGCHR-MSH',
      price: 1360000,
      comparePrice: 1815000,
      costPrice: 680000,
      category: 'Home & Garden',
      subCategory: 'Furniture',
      brand: 'Philips',
      seller: seller3,
      isFeatured: true,
      weight: 18.0,
      tags: ['ergonomic', 'office-chair', 'mesh', 'furniture', 'adjustable'],
      rating: 4.5,
      reviewCount: 78,
      viewCount: 2340,
      salesCount: 45,
    },
    {
      name: 'Non-Stick Cookware Set 12pc',
      description: 'Complete 12-piece non-stick cookware set including pots, pans, and lids. PFOA-free ceramic coating, dishwasher safe, and compatible with all cooktops including induction.',
      shortDesc: '12-Piece Non-Stick Cookware Set',
      sku: 'HE-COOKWR-12PC',
      price: 680000,
      comparePrice: 910000,
      costPrice: 340000,
      category: 'Home & Garden',
      subCategory: 'Kitchen',
      brand: 'Philips',
      seller: seller3,
      isFeatured: false,
      weight: 6.5,
      tags: ['cookware', 'non-stick', 'kitchen', 'induction', 'ceramic'],
      rating: 4.6,
      reviewCount: 145,
      viewCount: 3890,
      salesCount: 98,
    },
    // Sports - Seller 3 (HomeEssentials)
    {
      name: 'Adjustable Dumbbell Set 25kg',
      description: 'Space-saving adjustable dumbbell set from 2.5kg to 25kg per dumbbell. Quick-change dial mechanism, durable steel construction, and included storage tray.',
      shortDesc: 'Adjustable Dumbbell Set 2.5-25kg',
      sku: 'HE-ADMBL-25KG',
      price: 860000,
      comparePrice: 1135000,
      costPrice: 430000,
      category: 'Sports',
      subCategory: 'Fitness',
      brand: 'Adidas',
      seller: seller3,
      isFeatured: true,
      weight: 28.0,
      tags: ['dumbbell', 'adjustable', 'fitness', 'strength', 'home-gym'],
      rating: 4.4,
      reviewCount: 112,
      viewCount: 2890,
      salesCount: 78,
    },
    {
      name: 'Football Pro Official Size 5',
      description: 'Official size 5 football with FIFA Quality Pro certification. Thermal-bonded panels for consistent flight, textured surface for enhanced grip and control.',
      shortDesc: 'Official Size 5 Football Pro',
      sku: 'HE-FTBALL-PRO5',
      price: 160000,
      comparePrice: 205000,
      costPrice: 80000,
      category: 'Sports',
      subCategory: 'Team Sports',
      brand: 'Nike',
      seller: seller3,
      isFeatured: false,
      weight: 0.43,
      tags: ['football', 'soccer', 'official', 'size-5', 'fifa'],
      rating: 4.3,
      reviewCount: 89,
      viewCount: 2340,
      salesCount: 67,
    },
  ]

  const products: Awaited<ReturnType<typeof db.product.create>>[] = []
  for (const seed of productSeeds) {
    const productSlug = slugify(seed.name)
    const images = JSON.stringify([
      picsumUrl(`${productSlug}-1`),
      picsumUrl(`${productSlug}-2`),
      picsumUrl(`${productSlug}-3`),
    ])
    const tags = JSON.stringify(seed.tags)
    const dimensions = JSON.stringify({ length: 30, width: 20, height: 10 })

    const product = await db.product.create({
      data: {
        name: seed.name,
        slug: productSlug,
        description: seed.description,
        shortDesc: seed.shortDesc,
        sku: seed.sku,
        price: seed.price,
        comparePrice: seed.comparePrice,
        costPrice: seed.costPrice,
        images,
        isActive: true,
        isFeatured: seed.isFeatured,
        isDigital: false,
        weight: seed.weight,
        dimensions,
        tags,
        rating: seed.rating,
        reviewCount: seed.reviewCount,
        viewCount: seed.viewCount,
        salesCount: seed.salesCount,
        sellerId: seed.seller.id,
        categoryId: categories[seed.category].id,
        subCategoryId: subCategories[`${seed.category}-${seed.subCategory}`].id,
        brandId: brands[seed.brand].id,
      },
    })
    products.push(product)
  }

  console.log(`  Created ${products.length} products`)

  // ==========================================
  // 7. PRODUCT VARIANTS
  // ==========================================
  console.log('🔀 Creating product variants...')

  const variantSeeds = [
    // iPhone 15 Pro Max - Colors
    {
      productIndex: 0,
      variants: [
        { name: 'Natural Titanium', sku: 'TZ-IPH15PM-256-NT', price: 5450000, comparePrice: 5900000, attributes: { color: 'Natural Titanium', storage: '256GB' } },
        { name: 'Blue Titanium', sku: 'TZ-IPH15PM-256-BT', price: 5450000, comparePrice: 5900000, attributes: { color: 'Blue Titanium', storage: '256GB' } },
        { name: 'Black Titanium', sku: 'TZ-IPH15PM-256-BKT', price: 5450000, comparePrice: 5900000, attributes: { color: 'Black Titanium', storage: '256GB' } },
      ],
    },
    // Samsung Galaxy S24 Ultra - Colors
    {
      productIndex: 1,
      variants: [
        { name: 'Titanium Black', sku: 'TZ-SGS24U-512-BK', price: 5900000, comparePrice: 6400000, attributes: { color: 'Titanium Black', storage: '512GB' } },
        { name: 'Titanium Violet', sku: 'TZ-SGS24U-512-VI', price: 5900000, comparePrice: 6400000, attributes: { color: 'Titanium Violet', storage: '512GB' } },
      ],
    },
    // Nike Air Max 270 - Sizes
    {
      productIndex: 10,
      variants: [
        { name: 'Size 42 / Black', sku: 'FH-NKAM270-BLK-42', price: 725000, comparePrice: 860000, attributes: { color: 'Black', size: '42' } },
        { name: 'Size 43 / Black', sku: 'FH-NKAM270-BLK-43', price: 725000, comparePrice: 860000, attributes: { color: 'Black', size: '43' } },
        { name: 'Size 44 / Black', sku: 'FH-NKAM270-BLK-44', price: 725000, comparePrice: 860000, attributes: { color: 'Black', size: '44' } },
        { name: 'Size 45 / White', sku: 'FH-NKAM270-WHT-45', price: 725000, comparePrice: 860000, attributes: { color: 'White', size: '45' } },
      ],
    },
    // Adidas Ultraboost 23 - Sizes
    {
      productIndex: 11,
      variants: [
        { name: 'Size 42 / Cloud White', sku: 'FH-ADUB23-WHT-42', price: 860000, comparePrice: 860000, attributes: { color: 'Cloud White', size: '42' } },
        { name: 'Size 43 / Cloud White', sku: 'FH-ADUB23-WHT-43', price: 860000, comparePrice: 860000, attributes: { color: 'Cloud White', size: '43' } },
        { name: 'Size 44 / Core Black', sku: 'FH-ADUB23-BLK-44', price: 860000, comparePrice: 860000, attributes: { color: 'Core Black', size: '44' } },
      ],
    },
    // Classic Denim Jacket - Sizes
    {
      productIndex: 12,
      variants: [
        { name: 'Size M', sku: 'FH-DNMJKT-M-BLU-M', price: 410000, comparePrice: 545000, attributes: { size: 'M' } },
        { name: 'Size L', sku: 'FH-DNMJKT-M-BLU-L', price: 410000, comparePrice: 545000, attributes: { size: 'L' } },
        { name: 'Size XL', sku: 'FH-DNMJKT-M-BLU-XL', price: 410000, comparePrice: 545000, attributes: { size: 'XL' } },
      ],
    },
    // Floral Summer Dress - Sizes
    {
      productIndex: 13,
      variants: [
        { name: 'Size S', sku: 'FH-FLDRS-W-MLT-S', price: 320000, comparePrice: 320000, attributes: { size: 'S' } },
        { name: 'Size M', sku: 'FH-FLDRS-W-MLT-M', price: 320000, comparePrice: 320000, attributes: { size: 'M' } },
        { name: 'Size L', sku: 'FH-FLDRS-W-MLT-L', price: 320000, comparePrice: 320000, attributes: { size: 'L' } },
      ],
    },
    // Sony WH-1000XM5 - Colors
    {
      productIndex: 4,
      variants: [
        { name: 'Black', sku: 'TZ-SNYXM5-BLK', price: 1590000, comparePrice: 1800000, attributes: { color: 'Black' } },
        { name: 'Silver', sku: 'TZ-SNYXM5-SLV', price: 1590000, comparePrice: 1800000, attributes: { color: 'Silver' } },
      ],
    },
  ]

  const allVariants: Awaited<ReturnType<typeof db.productVariant.create>>[] = []
  for (const seed of variantSeeds) {
    const product = products[seed.productIndex]
    for (const v of seed.variants) {
      const variant = await db.productVariant.create({
        data: {
          productId: product.id,
          sku: v.sku,
          name: v.name,
          price: v.price,
          comparePrice: v.comparePrice,
          attributes: JSON.stringify(v.attributes),
          images: JSON.stringify([picsumUrl(`${v.sku.toLowerCase()}`)]),
          isActive: true,
        },
      })
      allVariants.push(variant)
    }
  }

  console.log(`  Created ${allVariants.length} product variants`)

  // ==========================================
  // 8. INVENTORY
  // ==========================================
  console.log('📦 Creating inventory...')

  // Specific inventory values per product (no random)
  const inventoryMap: Record<number, { quantity: number; reserved: number }> = {
    // High-demand items (iPhone, Samsung): quantity 45-80
    0: { quantity: 65, reserved: 7 },   // iPhone 15 Pro Max
    1: { quantity: 58, reserved: 5 },   // Samsung Galaxy S24 Ultra
    // Mid-range items: quantity 30-60
    2: { quantity: 32, reserved: 3 },   // MacBook Pro 16"
    3: { quantity: 45, reserved: 4 },   // Dell XPS 15
    5: { quantity: 38, reserved: 3 },   // HP Spectre x360
    6: { quantity: 78, reserved: 6 },   // Samsung Galaxy Buds2 Pro
    8: { quantity: 42, reserved: 4 },   // Bosch Power Drill
    9: { quantity: 55, reserved: 5 },   // Philips Hue Starter Kit
    15: { quantity: 120, reserved: 8 }, // Athletic T-Shirt (popular, cheap)
    16: { quantity: 65, reserved: 5 },  // Yoga Mat
    17: { quantity: 88, reserved: 6 },  // Running Shorts
    19: { quantity: 48, reserved: 4 },  // Luxury Skincare Set
    20: { quantity: 35, reserved: 3 },  // LEGO Architecture
    21: { quantity: 95, reserved: 7 },  // Wireless Charging Pad
    // Niche items: quantity 15-40
    7: { quantity: 25, reserved: 2 },   // LG Gram 17
    14: { quantity: 28, reserved: 2 },  // Premium Wool Overcoat
    18: { quantity: 22, reserved: 2 },  // Camping Tent
    // New products - Seller 3
    22: { quantity: 78, reserved: 3 },  // The Art of Programming
    23: { quantity: 42, reserved: 2 },  // World History Encyclopedia
    24: { quantity: 65, reserved: 4 },  // Children's Adventure Stories
    25: { quantity: 55, reserved: 4 },  // Long-Lasting Lipstick Collection
    26: { quantity: 30, reserved: 2 },  // Premium Cologne Noir
    27: { quantity: 25, reserved: 2 },  // RC Racing Car Pro
    28: { quantity: 38, reserved: 3 },  // Strategy Board Game Deluxe
    29: { quantity: 85, reserved: 6 },  // Car Phone Mount Ultra
    30: { quantity: 18, reserved: 1 },  // LED Headlight Conversion Kit
    32: { quantity: 35, reserved: 3 },  // Non-Stick Cookware Set
    33: { quantity: 20, reserved: 2 },  // Adjustable Dumbbell Set
    34: { quantity: 72, reserved: 5 },  // Football Pro
    // Low-stock items: quantity 5-12
    31: { quantity: 12, reserved: 1 },  // Ergonomic Office Chair (expensive)
  }

  // Variant-specific inventory values
  const variantInventoryMap: Record<string, { quantity: number; reserved: number }> = {
    // iPhone 15 Pro Max variants
    'TZ-IPH15PM-256-NT': { quantity: 22, reserved: 3 },
    'TZ-IPH15PM-256-BT': { quantity: 20, reserved: 2 },
    'TZ-IPH15PM-256-BKT': { quantity: 23, reserved: 2 },
    // Samsung Galaxy S24 Ultra variants
    'TZ-SGS24U-512-BK': { quantity: 28, reserved: 3 },
    'TZ-SGS24U-512-VI': { quantity: 30, reserved: 2 },
    // Nike Air Max 270 variants
    'FH-NKAM270-BLK-42': { quantity: 18, reserved: 2 },
    'FH-NKAM270-BLK-43': { quantity: 20, reserved: 2 },
    'FH-NKAM270-BLK-44': { quantity: 15, reserved: 1 },
    'FH-NKAM270-WHT-45': { quantity: 12, reserved: 1 },
    // Adidas Ultraboost 23 variants
    'FH-ADUB23-WHT-42': { quantity: 18, reserved: 2 },
    'FH-ADUB23-WHT-43': { quantity: 16, reserved: 1 },
    'FH-ADUB23-BLK-44': { quantity: 14, reserved: 1 },
    // Classic Denim Jacket variants
    'FH-DNMJKT-M-BLU-M': { quantity: 12, reserved: 1 },
    'FH-DNMJKT-M-BLU-L': { quantity: 15, reserved: 2 },
    'FH-DNMJKT-M-BLU-XL': { quantity: 10, reserved: 1 },
    // Floral Summer Dress variants
    'FH-FLDRS-W-MLT-S': { quantity: 10, reserved: 1 },
    'FH-FLDRS-W-MLT-M': { quantity: 12, reserved: 1 },
    'FH-FLDRS-W-MLT-L': { quantity: 8, reserved: 1 },
    // Sony WH-1000XM5 variants
    'TZ-SNYXM5-BLK': { quantity: 28, reserved: 3 },
    'TZ-SNYXM5-SLV': { quantity: 25, reserved: 2 },
  }

  let inventoryCount = 0

  // Inventory for products without variants
  for (let i = 0; i < products.length; i++) {
    const product = products[i]
    const hasVariants = allVariants.some((v) => v.productId === product.id)
    if (!hasVariants) {
      const inv = inventoryMap[i] || { quantity: 30, reserved: 2 }
      await db.inventory.create({
        data: {
          productId: product.id,
          quantity: inv.quantity,
          reserved: inv.reserved,
          lowStockThreshold: 5,
          warehouse: 'main',
        },
      })
      inventoryCount++
    }
  }

  // Inventory for products with variants
  for (const variant of allVariants) {
    const inv = variantInventoryMap[variant.sku] || { quantity: 15, reserved: 1 }
    await db.inventory.create({
      data: {
        productId: variant.productId,
        variantId: variant.id,
        quantity: inv.quantity,
        reserved: inv.reserved,
        lowStockThreshold: 5,
        warehouse: 'main',
      },
    })
    inventoryCount++
  }

  console.log(`  Created ${inventoryCount} inventory records`)

  // ==========================================
  // 9. SHIPPING METHODS
  // ==========================================
  console.log('🚚 Creating shipping methods...')

  await db.shippingMethod.createMany({
    data: [
      {
        name: 'Standard Shipping',
        description: 'Reliable ground shipping for everyday orders',
        price: 25000,
        estimatedDays: '5-7',
        isActive: true,
      },
      {
        name: 'Express Shipping',
        description: 'Fast delivery for when you need it sooner',
        price: 50000,
        estimatedDays: '2-3',
        isActive: true,
      },
      {
        name: 'Next Day Delivery',
        description: 'Guaranteed next business day delivery',
        price: 100000,
        estimatedDays: '1',
        isActive: true,
      },
    ],
  })

  console.log(`  Created 3 shipping methods`)

  // ==========================================
  // 10. ADDRESSES
  // ==========================================
  console.log('📍 Creating addresses...')

  const addressData = [
    // Client 1 - Alice
    {
      userId: client1User.id,
      label: 'Maison',
      firstName: 'Alice',
      lastName: 'Martin',
      phone: '+33 6 12 34 56 78',
      street: '15 Rue de la Paix',
      city: 'Paris',
      state: 'Île-de-France',
      zipCode: '75002',
      country: 'France',
      isDefault: true,
    },
    {
      userId: client1User.id,
      label: 'Bureau',
      firstName: 'Alice',
      lastName: 'Martin',
      phone: '+33 6 12 34 56 78',
      street: '42 Avenue des Champs-Élysées',
      city: 'Paris',
      state: 'Île-de-France',
      zipCode: '75008',
      country: 'France',
      isDefault: false,
    },
    // Client 2 - Bob
    {
      userId: client2User.id,
      label: 'Maison',
      firstName: 'Bob',
      lastName: 'Dupont',
      phone: '+33 6 98 76 54 32',
      street: '8 Boulevard Saint-Germain',
      city: 'Lyon',
      state: 'Auvergne-Rhône-Alpes',
      zipCode: '69005',
      country: 'France',
      isDefault: true,
    },
    {
      userId: client2User.id,
      label: 'Domicile secondaire',
      firstName: 'Bob',
      lastName: 'Dupont',
      phone: '+33 6 98 76 54 32',
      street: '3 Promenade des Anglais',
      city: 'Nice',
      state: 'Provence-Alpes-Côte d\'Azur',
      zipCode: '06000',
      country: 'France',
      isDefault: false,
    },
    // Client 3 - Claire
    {
      userId: client3User.id,
      label: 'Maison',
      firstName: 'Claire',
      lastName: 'Bernard',
      phone: '+33 6 55 44 33 22',
      street: '27 Rue de Rivoli',
      city: 'Marseille',
      state: 'Provence-Alpes-Côte d\'Azur',
      zipCode: '13001',
      country: 'France',
      isDefault: true,
    },
    {
      userId: client3User.id,
      label: 'Bureau',
      firstName: 'Claire',
      lastName: 'Bernard',
      phone: '+33 6 55 44 33 22',
      street: '12 Place de la Comédie',
      city: 'Marseille',
      state: 'Provence-Alpes-Côte d\'Azur',
      zipCode: '13002',
      country: 'France',
      isDefault: false,
    },
  ]

  for (const addr of addressData) {
    await db.address.create({ data: addr })
  }

  console.log(`  Created ${addressData.length} addresses`)

  // ==========================================
  // 11. REVIEWS
  // ==========================================
  console.log('⭐ Creating reviews...')

  const reviewData = [
    { productIndex: 0, user: client1User, rating: 5, title: 'Absolutely amazing phone!', comment: 'The camera quality is incredible and the battery lasts all day. Best iPhone yet!', helpfulYes: 24, helpfulNo: 2 },
    { productIndex: 1, user: client2User, rating: 4, title: 'Great phone, minor issues', comment: 'Love the S Pen and display. The AI features are cool but sometimes glitchy. Still a fantastic device.', helpfulYes: 18, helpfulNo: 3 },
    { productIndex: 2, user: client1User, rating: 5, title: 'Powerhouse laptop', comment: 'This MacBook Pro handles everything I throw at it. Video editing is a breeze with the M3 Max chip.', helpfulYes: 31, helpfulNo: 1 },
    { productIndex: 4, user: client3User, rating: 5, title: 'Best noise cancelling headphones', comment: 'The noise cancellation on the XM5 is unmatched. Super comfortable for long listening sessions.', helpfulYes: 27, helpfulNo: 2 },
    { productIndex: 4, user: client2User, rating: 4, title: 'Great but pricey', comment: 'Excellent sound quality and comfort. A bit expensive compared to competitors but worth it for the ANC.', helpfulYes: 14, helpfulNo: 4 },
    { productIndex: 10, user: client1User, rating: 4, title: 'Comfortable daily wear', comment: 'Super comfortable for all-day wear. The Air unit provides great cushioning. Runs slightly narrow.', helpfulYes: 19, helpfulNo: 3 },
    { productIndex: 11, user: client3User, rating: 5, title: 'Best running shoe I have owned', comment: 'The Boost cushioning is like running on clouds. Great energy return and the Primeknit upper fits like a sock.', helpfulYes: 22, helpfulNo: 1 },
    { productIndex: 13, user: client2User, rating: 3, title: 'Nice dress, runs small', comment: 'Beautiful dress but sizing runs small. Order a size up. The fabric quality is excellent though.', helpfulYes: 8, helpfulNo: 5 },
    { productIndex: 19, user: client1User, rating: 5, title: 'Transformed my skincare routine', comment: 'This set has everything you need. My skin has never looked better. The serum is absolutely divine!', helpfulYes: 35, helpfulNo: 2 },
    { productIndex: 3, user: client3User, rating: 4, title: 'Stunning OLED display', comment: 'The OLED screen is gorgeous. Performance is excellent for creative work. Battery life could be better.', helpfulYes: 12, helpfulNo: 3 },
    { productIndex: 16, user: client2User, rating: 5, title: 'Perfect for daily practice', comment: 'Great grip, excellent cushioning, and the carrying strap is a nice touch. Eco-friendly material is a bonus.', helpfulYes: 16, helpfulNo: 2 },
    { productIndex: 8, user: client1User, rating: 4, title: 'Solid drill for home use', comment: 'Good power and the accessory set is comprehensive. Perfect for DIY projects around the house.', helpfulYes: 11, helpfulNo: 4 },
    // Reviews for new products
    { productIndex: 22, user: client3User, rating: 5, title: 'Essential for every developer', comment: 'Clear explanations, great examples. This book changed how I approach problem-solving in code.', helpfulYes: 15, helpfulNo: 1 },
    { productIndex: 25, user: client2User, rating: 4, title: 'Beautiful colors, long wear', comment: 'The colors are vibrant and they last through a full workday. The moisturizing formula is a nice touch.', helpfulYes: 9, helpfulNo: 2 },
    { productIndex: 28, user: client1User, rating: 5, title: 'Best family game night addition', comment: 'We play this every weekend now. The wooden pieces are high quality and the strategy depth is impressive.', helpfulYes: 20, helpfulNo: 1 },
    { productIndex: 31, user: client3User, rating: 4, title: 'Great chair for long hours', comment: 'The lumbar support is excellent. Assembly took about 30 minutes. Very comfortable for 8+ hour work days.', helpfulYes: 13, helpfulNo: 3 },
    { productIndex: 33, user: client2User, rating: 4, title: 'Solid home gym addition', comment: 'Quick to change weights and the build quality is excellent. Saves so much space compared to a full dumbbell set.', helpfulYes: 10, helpfulNo: 2 },
  ]

  for (const review of reviewData) {
    const product = products[review.productIndex]
    await db.review.create({
      data: {
        productId: product.id,
        userId: review.user.id,
        rating: review.rating,
        title: review.title,
        comment: review.comment,
        images: review.rating === 5 ? JSON.stringify([picsumUrl(`review-${product.slug}`)]) : '[]',
        isVerified: true,
        helpfulYes: review.helpfulYes,
        helpfulNo: review.helpfulNo,
      },
    })
  }

  console.log(`  Created ${reviewData.length} reviews`)

  // ==========================================
  // 12. WISHLISTS + WISHLIST ITEMS
  // ==========================================
  console.log('❤️ Creating wishlists...')

  // Client 1 wishlist
  const wishlist1 = await db.wishlist.create({
    data: { userId: client1User.id },
  })
  await db.wishlistItem.createMany({
    data: [
      { wishlistId: wishlist1.id, productId: products[2].id },
      { wishlistId: wishlist1.id, productId: products[5].id },
      { wishlistId: wishlist1.id, productId: products[11].id },
    ],
  })

  // Client 2 wishlist
  const wishlist2 = await db.wishlist.create({
    data: { userId: client2User.id },
  })
  await db.wishlistItem.createMany({
    data: [
      { wishlistId: wishlist2.id, productId: products[0].id },
      { wishlistId: wishlist2.id, productId: products[19].id },
    ],
  })

  // Client 3 wishlist
  const wishlist3 = await db.wishlist.create({
    data: { userId: client3User.id },
  })
  await db.wishlistItem.createMany({
    data: [
      { wishlistId: wishlist3.id, productId: products[10].id },
      { wishlistId: wishlist3.id, productId: products[13].id },
      { wishlistId: wishlist3.id, productId: products[14].id },
    ],
  })

  console.log('  Created 3 wishlists with items')

  // ==========================================
  // 13. COUPONS
  // ==========================================
  console.log('🎟️ Creating coupons...')

  const now = new Date()
  const oneMonthFromNow = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000)
  const threeMonthsFromNow = new Date(now.getTime() + 90 * 24 * 60 * 60 * 1000)

  const coupon1 = await db.coupon.create({
    data: {
      code: 'WELCOME10',
      description: '10% off for new customers',
      type: 'PERCENTAGE',
      value: 10,
      minPurchase: 50,
      maxDiscount: 50,
      maxUses: 1000,
      usedCount: 45,
      startDate: now,
      endDate: threeMonthsFromNow,
      isActive: true,
      scope: 'GLOBAL',
    },
  })

  const coupon2 = await db.coupon.create({
    data: {
      code: 'SUMMER20',
      description: '20% off summer collection',
      type: 'PERCENTAGE',
      value: 20,
      minPurchase: 100,
      maxDiscount: 100,
      maxUses: 500,
      usedCount: 123,
      startDate: now,
      endDate: oneMonthFromNow,
      isActive: true,
      scope: 'GLOBAL',
    },
  })

  await db.coupon.create({
    data: {
      code: 'FREESHIP',
      description: 'Free shipping on orders over $30',
      type: 'FREE_SHIPPING',
      value: 0,
      minPurchase: 30,
      maxUses: 2000,
      usedCount: 567,
      startDate: now,
      endDate: threeMonthsFromNow,
      isActive: true,
      scope: 'GLOBAL',
    },
  })

  console.log('  Created 3 coupons')

  // ==========================================
  // 14. PROMOTIONS
  // ==========================================
  console.log('📢 Creating promotions...')

  const promo1 = await db.promotion.create({
    data: {
      name: 'Summer Sale',
      description: '15% off all electronics this summer',
      type: 'PERCENTAGE',
      value: 15,
      minPurchase: 0,
      maxDiscount: 200,
      startDate: now,
      endDate: oneMonthFromNow,
      isActive: true,
      scope: 'CATEGORY',
      categoryId: categories['Electronics'].id,
      sellerId: seller1.id,
    },
  })

  const promo2 = await db.promotion.create({
    data: {
      name: 'New Arrivals Fashion',
      description: '10% off new fashion arrivals',
      type: 'PERCENTAGE',
      value: 10,
      minPurchase: 0,
      maxDiscount: 100,
      startDate: now,
      endDate: oneMonthFromNow,
      isActive: true,
      scope: 'CATEGORY',
      categoryId: categories['Fashion'].id,
      sellerId: seller2.id,
    },
  })

  // Link products to promotions
  // Electronics products to Summer Sale
  const electronicsProducts = products.filter((p) => {
    const seed = productSeeds[products.indexOf(p)]
    return seed.category === 'Electronics'
  })
  for (const p of electronicsProducts.slice(0, 5)) {
    await db.product.update({
      where: { id: p.id },
      data: { promotions: { connect: { id: promo1.id } } },
    })
  }

  // Fashion products to New Arrivals
  const fashionProducts = products.filter((p) => {
    const seed = productSeeds[products.indexOf(p)]
    return seed.category === 'Fashion'
  })
  for (const p of fashionProducts.slice(0, 4)) {
    await db.product.update({
      where: { id: p.id },
      data: { promotions: { connect: { id: promo2.id } } },
    })
  }

  console.log('  Created 2 promotions with linked products')

  // ==========================================
  // 15. NOTIFICATIONS
  // ==========================================
  console.log('🔔 Creating notifications...')

  const notificationData = [
    {
      userId: client1User.id,
      title: 'Welcome to Marketplace!',
      message: 'Thanks for joining. Use code WELCOME10 for 10% off your first order!',
      type: 'PROMO',
      isRead: false,
      link: '/shop',
    },
    {
      userId: client1User.id,
      title: 'Your order has been shipped',
      message: 'Order #ORD-2024-001 is on its way. Track your delivery.',
      type: 'ORDER',
      isRead: true,
      link: '/orders',
    },
    {
      userId: client2User.id,
      title: 'Summer Sale is here!',
      message: 'Up to 15% off electronics. Limited time offer!',
      type: 'PROMO',
      isRead: false,
      link: '/shop?sale=summer',
    },
    {
      userId: client2User.id,
      title: 'Price drop alert',
      message: 'An item in your wishlist has dropped in price. Check it out!',
      type: 'INFO',
      isRead: false,
      link: '/wishlist',
    },
    {
      userId: client3User.id,
      title: 'Welcome to Marketplace!',
      message: 'Start exploring thousands of products from trusted sellers.',
      type: 'INFO',
      isRead: false,
      link: '/shop',
    },
    {
      userId: seller1User.id,
      title: 'New order received',
      message: 'You have a new order #ORD-2024-002. Please process it promptly.',
      type: 'ORDER',
      isRead: false,
      link: '/seller/orders',
    },
    {
      userId: adminUser.id,
      title: 'New seller registration',
      message: 'A new seller has registered and is awaiting approval.',
      type: 'INFO',
      isRead: false,
      link: '/admin/sellers',
    },
  ]

  for (const notif of notificationData) {
    await db.notification.create({ data: notif })
  }

  console.log(`  Created ${notificationData.length} notifications`)

  // ==========================================
  // 16. CARTS + CART ITEMS
  // ==========================================
  console.log('🛒 Creating cart for client1...')

  const cart1 = await db.cart.create({
    data: { userId: client1User.id },
  })

  // Add 2 items to cart
  await db.cartItem.create({
    data: {
      cartId: cart1.id,
      productId: products[4].id, // Sony WH-1000XM5
      quantity: 1,
    },
  })

  // Find a variant for Nike Air Max 270
  const nikeVariants = allVariants.filter((v) => v.productId === products[10].id)
  await db.cartItem.create({
    data: {
      cartId: cart1.id,
      productId: products[10].id, // Nike Air Max 270
      variantId: nikeVariants.length > 0 ? nikeVariants[0].id : null,
      quantity: 2,
    },
  })

  console.log('  Created cart with 2 items')

  // ==========================================
  // 17. ORDERS
  // ==========================================
  console.log('📋 Creating orders...')

  const addressJson = JSON.stringify({
    firstName: 'Alice',
    lastName: 'Martin',
    street: '15 Rue de la Paix',
    city: 'Paris',
    state: 'Île-de-France',
    zipCode: '75002',
    country: 'France',
    phone: '+33 6 12 34 56 78',
  })

  // Order 1 - Delivered order
  const order1 = await db.order.create({
    data: {
      orderNumber: 'ORD-2024-001',
      userId: client1User.id,
      status: 'DELIVERED',
      subtotal: 1549.98,
      shippingCost: 5.99,
      taxAmount: 155.0,
      discountAmount: 0,
      totalAmount: 1710.97,
      commissionTotal: 155.0,
      shippingAddress: addressJson,
      billingAddress: addressJson,
      trackingNumber: 'TRK-2024-ABC123',
      deliveredAt: new Date('2024-12-15'),
      couponId: null,
    },
  })

  // Order items for order 1
  await db.orderItem.create({
    data: {
      orderId: order1.id,
      productId: products[0].id, // iPhone 15 Pro Max
      sellerId: seller1.id,
      productName: products[0].name,
      sku: products[0].sku,
      quantity: 1,
      unitPrice: 1199.99,
      totalPrice: 1199.99,
      commission: 120.0,
      status: 'DELIVERED',
    },
  })

  await db.orderItem.create({
    data: {
      orderId: order1.id,
      productId: products[4].id, // Sony WH-1000XM5
      sellerId: seller1.id,
      productName: products[4].name,
      sku: products[4].sku,
      quantity: 1,
      unitPrice: 349.99,
      totalPrice: 349.99,
      commission: 35.0,
      status: 'DELIVERED',
    },
  })

  // Payment for order 1
  await db.payment.create({
    data: {
      orderId: order1.id,
      amount: 1710.97,
      currency: 'USD',
      status: 'COMPLETED',
      method: 'STRIPE',
      stripePaymentId: 'pi_demo_1234567890',
      paidAt: new Date('2024-12-10'),
    },
  })

  // Order 2 - Processing order
  const order2 = await db.order.create({
    data: {
      orderNumber: 'ORD-2024-002',
      userId: client2User.id,
      status: 'PROCESSING',
      subtotal: 279.98,
      shippingCost: 12.99,
      taxAmount: 28.0,
      discountAmount: 28.0,
      totalAmount: 292.97,
      commissionTotal: 33.6,
      shippingAddress: JSON.stringify({
        firstName: 'Bob',
        lastName: 'Dupont',
        street: '8 Boulevard Saint-Germain',
        city: 'Lyon',
        state: 'Auvergne-Rhône-Alpes',
        zipCode: '69005',
        country: 'France',
        phone: '+33 6 98 76 54 32',
      }),
      couponId: coupon2.id, // SUMMER20
      notes: 'Please leave at the door',
    },
  })

  // Order items for order 2
  await db.orderItem.create({
    data: {
      orderId: order2.id,
      productId: products[10].id, // Nike Air Max 270
      sellerId: seller2.id,
      productName: products[10].name,
      sku: products[10].sku,
      quantity: 1,
      unitPrice: 159.99,
      totalPrice: 159.99,
      commission: 19.2,
      status: 'PROCESSING',
    },
  })

  await db.orderItem.create({
    data: {
      orderId: order2.id,
      productId: products[16].id, // Yoga Mat
      sellerId: seller2.id,
      productName: products[16].name,
      sku: products[16].sku,
      quantity: 1,
      unitPrice: 49.99,
      totalPrice: 49.99,
      commission: 6.0,
      status: 'PROCESSING',
    },
  })

  await db.orderItem.create({
    data: {
      orderId: order2.id,
      productId: products[17].id, // Running Shorts
      sellerId: seller2.id,
      productName: products[17].name,
      sku: products[17].sku,
      quantity: 1,
      unitPrice: 44.99,
      totalPrice: 44.99,
      commission: 5.4,
      status: 'PROCESSING',
    },
  })

  // Payment for order 2
  await db.payment.create({
    data: {
      orderId: order2.id,
      amount: 292.97,
      currency: 'USD',
      status: 'COMPLETED',
      method: 'STRIPE',
      stripePaymentId: 'pi_demo_0987654321',
      paidAt: new Date(),
    },
  })

  console.log('  Created 2 orders with items and payments')

  // ==========================================
  // 18. TRANSACTIONS
  // ==========================================
  console.log('💰 Creating transactions...')

  await db.transaction.createMany({
    data: [
      {
        type: 'SALE',
        amount: 1710.97,
        currency: 'USD',
        status: 'COMPLETED',
        orderId: order1.id,
        sellerId: seller1.id,
        userId: client1User.id,
        description: 'Order #ORD-2024-001 payment',
      },
      {
        type: 'COMMISSION',
        amount: 155.0,
        currency: 'USD',
        status: 'COMPLETED',
        orderId: order1.id,
        sellerId: seller1.id,
        description: 'Platform commission for Order #ORD-2024-001',
      },
      {
        type: 'SALE',
        amount: 292.97,
        currency: 'USD',
        status: 'COMPLETED',
        orderId: order2.id,
        sellerId: seller2.id,
        userId: client2User.id,
        description: 'Order #ORD-2024-002 payment',
      },
      {
        type: 'COMMISSION',
        amount: 33.6,
        currency: 'USD',
        status: 'COMPLETED',
        orderId: order2.id,
        sellerId: seller2.id,
        description: 'Platform commission for Order #ORD-2024-002',
      },
    ],
  })

  console.log('  Created 4 transactions')

  // ==========================================
  // 19. ACTIVITY LOGS
  // ==========================================
  console.log('📝 Creating activity logs...')

  await db.activityLog.createMany({
    data: [
      {
        userId: client1User.id,
        action: 'PLACE_ORDER',
        entity: 'Order',
        entityId: order1.id,
        metadata: JSON.stringify({ orderNumber: 'ORD-2024-001' }),
      },
      {
        userId: client2User.id,
        action: 'PLACE_ORDER',
        entity: 'Order',
        entityId: order2.id,
        metadata: JSON.stringify({ orderNumber: 'ORD-2024-002' }),
      },
      {
        userId: client1User.id,
        action: 'ADD_TO_CART',
        entity: 'Product',
        entityId: products[4].id,
        metadata: JSON.stringify({ productName: products[4].name }),
      },
      {
        userId: client1User.id,
        action: 'WRITE_REVIEW',
        entity: 'Review',
        entityId: products[0].id,
        metadata: JSON.stringify({ productName: products[0].name, rating: 5 }),
      },
      {
        userId: adminUser.id,
        action: 'APPROVE_SELLER',
        entity: 'Seller',
        entityId: seller1.id,
        metadata: JSON.stringify({ shopName: 'TechZone' }),
      },
      {
        userId: adminUser.id,
        action: 'APPROVE_SELLER',
        entity: 'Seller',
        entityId: seller2.id,
        metadata: JSON.stringify({ shopName: 'FashionHub' }),
      },
      {
        userId: adminUser.id,
        action: 'APPROVE_SELLER',
        entity: 'Seller',
        entityId: seller3.id,
        metadata: JSON.stringify({ shopName: 'HomeEssentials' }),
      },
    ],
  })

  console.log('  Created 7 activity logs')

  // ==========================================
  // DONE
  // ==========================================
  console.log('')
  // ==========================================
  // NOTIFICATIONS
  // ==========================================
  console.log('🔔 Creating notifications...')

  const notifNow = new Date()
  const hourMs = 3600000

  // Client notifications
  const clientNotifs = [
    { userId: client1User.id, title: 'Bienvenue sur MarketZone !', message: 'Merci de votre inscription. Découvrez nos produits et commencez vos achats dès maintenant !', type: 'SUCCESS', isRead: false, link: undefined, createdAt: new Date(notifNow.getTime() - 1 * hourMs) },
    { userId: client1User.id, title: 'Commande en attente de paiement', message: 'Votre commande ORD-2024-ALICE1 a été passée avec succès. Veuillez effectuer le paiement via MVola au numéro +261 38 75 164 80. Montant : 6 175 000 Ar', type: 'WARNING', isRead: false, link: '/orders', createdAt: new Date(notifNow.getTime() - 3 * hourMs) },
    { userId: client1User.id, title: 'Commande CONFIRMÉE - ORD-2024-ALICE2', message: 'Votre commande a été confirmée par le vendeur TechZone. Elle est en cours de préparation.', type: 'ORDER', isRead: true, link: '/orders', createdAt: new Date(notifNow.getTime() - 24 * hourMs) },
    { userId: client1User.id, title: 'Commande EXPÉDIÉE - ORD-2024-ALICE3', message: 'Votre commande a été expédiée ! Vous la recevrez bientôt.', type: 'SUCCESS', isRead: true, link: '/orders', createdAt: new Date(notifNow.getTime() - 48 * hourMs) },
    { userId: client1User.id, title: 'Promotion : -20% sur les écouteurs', message: 'TechZone offre 20% de réduction sur tous les écouteurs cette semaine ! Profitez-en vite.', type: 'PROMO', isRead: false, link: '/search', createdAt: new Date(notifNow.getTime() - 6 * hourMs) },
    { userId: client2User.id, title: 'Bienvenue sur MarketZone !', message: 'Merci de votre inscription. Découvrez des milliers de produits auprès de vendeurs vérifiés.', type: 'SUCCESS', isRead: false, link: undefined, createdAt: new Date(notifNow.getTime() - 2 * hourMs) },
    { userId: client2User.id, title: 'Commande LIVRÉE - ORD-2024-BOB1', message: 'Votre commande a été livrée avec succès ! N\'hésitez pas à laisser un avis sur les produits.', type: 'SUCCESS', isRead: true, link: '/orders', createdAt: new Date(notifNow.getTime() - 72 * hourMs) },
    { userId: client3User.id, title: 'Bienvenue sur MarketZone !', message: 'Merci de votre inscription. Parcourez nos catégories et trouvez les meilleurs produits.', type: 'SUCCESS', isRead: false, link: undefined, createdAt: new Date(notifNow.getTime() - 4 * hourMs) },
    { userId: client3User.id, title: 'Promotion : Soldes d\'été', message: 'Jusqu\'à 50% de réduction sur la mode et les accessoires. Offre limitée !', type: 'PROMO', isRead: false, link: '/search', createdAt: new Date(notifNow.getTime() - 12 * hourMs) },
  ]

  // Seller notifications
  const sellerNotifs = [
    { userId: seller1User.id, title: 'Votre boutique est approuvée !', message: 'Votre boutique "TechZone" a été approuvée ! Vous pouvez maintenant commencer à vendre.', type: 'SUCCESS', isRead: true, link: '/seller-dashboard', createdAt: new Date(notifNow.getTime() - 168 * hourMs) },
    { userId: seller1User.id, title: 'Nouvelle commande reçue', message: 'Vous avez reçu une nouvelle commande ORD-2024-ALICE1 de Alice Martin. Veuillez la traiter dès que possible.', type: 'ORDER', isRead: false, link: '/seller-dashboard', createdAt: new Date(notifNow.getTime() - 3 * hourMs) },
    { userId: seller1User.id, title: 'Nouvelle commande reçue', message: 'Vous avez reçu une nouvelle commande ORD-2024-ALICE2 de Alice Martin. Un paiement MVola est en attente.', type: 'ORDER', isRead: false, link: '/seller-dashboard', createdAt: new Date(notifNow.getTime() - 5 * hourMs) },
    { userId: seller1User.id, title: 'Rappel : Stock faible', message: 'Le produit "iPhone 15 Pro Max" a un stock faible (3 unités restantes). Pensez à réapprovisionner.', type: 'WARNING', isRead: false, link: '/seller-dashboard', createdAt: new Date(notifNow.getTime() - 8 * hourMs) },
    { userId: seller2User.id, title: 'Votre boutique est approuvée !', message: 'Votre boutique "FashionHub" a été approuvée ! Vous pouvez maintenant commencer à vendre.', type: 'SUCCESS', isRead: true, link: '/seller-dashboard', createdAt: new Date(notifNow.getTime() - 168 * hourMs) },
    { userId: seller2User.id, title: 'Nouvelle commande reçue', message: 'Vous avez reçu une nouvelle commande ORD-2024-BOB1 de Bob Dupont. Veuillez la traiter.', type: 'ORDER', isRead: true, link: '/seller-dashboard', createdAt: new Date(notifNow.getTime() - 96 * hourMs) },
    { userId: seller2User.id, title: 'Promotion créée avec succès', message: 'Votre promotion "Soldes d\'été" a été créée et est maintenant active.', type: 'SUCCESS', isRead: true, link: '/seller-dashboard', createdAt: new Date(notifNow.getTime() - 48 * hourMs) },
    { userId: seller3User.id, title: 'Votre boutique est approuvée !', message: 'Votre boutique "HomeEssentials" a été approuvée ! Vous pouvez maintenant commencer à vendre.', type: 'SUCCESS', isRead: true, link: '/seller-dashboard', createdAt: new Date(notifNow.getTime() - 168 * hourMs) },
    { userId: seller3User.id, title: 'Nouveau produit ajouté avec succès', message: 'Votre produit "Ergonomic Office Chair" a été ajouté à votre boutique.', type: 'INFO', isRead: true, link: '/seller-dashboard', createdAt: new Date(notifNow.getTime() - 24 * hourMs) },
  ]

  // Admin notifications
  const adminNotifs = [
    { userId: adminUser.id, title: 'Nouveau vendeur inscrit', message: 'Un nouveau vendeur "TechZone" (John Tech) s\'est inscrit et attend votre approbation.', type: 'INFO', isRead: true, link: '/admin-dashboard', createdAt: new Date(notifNow.getTime() - 200 * hourMs) },
    { userId: adminUser.id, title: 'Nouveau vendeur inscrit', message: 'Un nouveau vendeur "FashionHub" (Marie Fashion) s\'est inscrit et attend votre approbation.', type: 'INFO', isRead: true, link: '/admin-dashboard', createdAt: new Date(notifNow.getTime() - 192 * hourMs) },
    { userId: adminUser.id, title: 'Nouveau vendeur inscrit', message: 'Un nouveau vendeur "HomeEssentials" (Pierre Maison) s\'est inscrit et attend votre approbation.', type: 'INFO', isRead: true, link: '/admin-dashboard', createdAt: new Date(notifNow.getTime() - 180 * hourMs) },
    { userId: adminUser.id, title: 'Nouveau produit ajouté', message: 'TechZone a ajouté un nouveau produit : "iPhone 15 Pro Max"', type: 'INFO', isRead: false, link: '/admin-dashboard', createdAt: new Date(notifNow.getTime() - 10 * hourMs) },
    { userId: adminUser.id, title: 'Nouvelle commande passée', message: 'Une nouvelle commande ORD-2024-ALICE1 a été passée. Montant total : 6 175 000 Ar', type: 'ORDER', isRead: false, link: '/admin-dashboard', createdAt: new Date(notifNow.getTime() - 3 * hourMs) },
    { userId: adminUser.id, title: 'Nouvelle promotion créée', message: 'FashionHub a créé une nouvelle promotion "Soldes d\'été" - 50% de réduction.', type: 'PROMO', isRead: false, link: '/admin-dashboard', createdAt: new Date(notifNow.getTime() - 48 * hourMs) },
    { userId: adminUser.id, title: 'Rapport hebdomadaire', message: 'Résumé de la semaine : 12 commandes, 3 nouveaux utilisateurs, 5 nouveaux produits. Chiffre d\'affaires : 45 200 000 Ar', type: 'INFO', isRead: false, link: '/admin-dashboard', createdAt: new Date(notifNow.getTime() - 24 * hourMs) },
  ]

  const allNotifs = [...clientNotifs, ...sellerNotifs, ...adminNotifs]
  for (const notif of allNotifs) {
    await db.notification.create({ data: notif })
  }
  console.log(`  Created ${allNotifs.length} notifications`)

  console.log('✅ Seed completed successfully!')
  console.log('')
  console.log('📊 Summary:')
  console.log('  👤 Users: 7 (1 admin, 3 sellers, 3 clients)')
  console.log('  📁 Categories: 8')
  console.log('  📂 SubCategories: 24')
  console.log('  🏷️ Brands: 15')
  console.log('  🏪 Sellers: 3')
  console.log(`  📦 Products: ${products.length}`)
  console.log(`  🔀 Product Variants: ${allVariants.length}`)
  console.log(`  📦 Inventory Records: ${inventoryCount}`)
  console.log('  🚚 Shipping Methods: 3')
  console.log(`  📍 Addresses: ${addressData.length}`)
  console.log(`  ⭐ Reviews: ${reviewData.length}`)
  console.log('  ❤️ Wishlists: 3')
  console.log('  🎟️ Coupons: 3')
  console.log('  📢 Promotions: 2')
  console.log(`  🔔 Notifications: ${notificationData.length}`)
  console.log('  🛒 Carts: 1 (with 2 items)')
  console.log('  📋 Orders: 2 (with payments)')
  console.log('  💰 Transactions: 4')
  console.log('  📝 Activity Logs: 7')
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e)
    process.exit(1)
  })
  .finally(async () => {
    await db.$disconnect()
  })
