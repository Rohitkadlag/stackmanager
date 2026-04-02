"""Large-scale seed script with maximum traceability data.
Run: python -m app.db.seed_large
"""
import asyncio
import random
import uuid
from datetime import date, datetime, timedelta, timezone

from sqlalchemy import select

from app.core.security import hash_password
from app.db.base import Base
from app.db.engine import AsyncSessionLocal, engine
from app.db.models import (
    AccountAssignment,
    Approval,
    ApprovalComment,
    ApprovalRule,
    AuditLog,
    Comment,
    Customer,
    DiscountRule,
    Hunter,
    Lead,
    LeadActivity,
    LeadAssignment,
    LeadStageHistory,
    Notification,
    Order,
    OrderLine,
    OrderLineGold,
    OrderLinePricing,
    PerformanceSnapshot,
    PriceList,
    Product,
    ProductCategory,
    ProductStoneDetail,
    ProductVariant,
    SalesManager,
    Store,
    StoreAssignment,
    Tenant,
    Territory,
    TerritoryAssignment,
    User,
)

random.seed(42)

NOW = datetime.now(timezone.utc)


def rnd(lo, hi, decimals=2):
    return round(random.uniform(lo, hi), decimals)


def days_ago(n, jitter_hours=0):
    return NOW - timedelta(days=n, hours=random.randint(0, max(1, jitter_hours)))


CITIES = ["Delhi", "Mumbai", "Bangalore", "Pune", "Chennai", "Hyderabad",
          "Jaipur", "Surat", "Lucknow", "Ahmedabad", "Kolkata", "Nagpur"]
STATES = ["Delhi", "Maharashtra", "Karnataka", "Maharashtra", "Tamil Nadu",
          "Telangana", "Rajasthan", "Gujarat", "Uttar Pradesh", "Gujarat",
          "West Bengal", "Maharashtra"]

HUNTER_NAMES = [
    "Vikram Singh", "Ananya Reddy", "Rohit Joshi", "Meera Iyer", "Karan Malhotra",
    "Preethi Nair", "Arjun Kapoor", "Deepika Rao", "Nikhil Sharma", "Sneha Patel",
    "Siddharth Bose", "Kavya Menon",
]

COMPANY_NAMES = [
    "Shree Jewellers", "Kundan Palace", "Annapurna Gold House", "Lakshmi Diamonds",
    "Rani Jewels", "Meenakshi Arts", "Sagar Gold", "Diamond Plaza", "Royal Ornaments",
    "Heritage Jewels", "Golden Gate Jewels", "Star Ornaments", "Gem World", "Crystal Jewels",
    "Prestige Gold", "Classic Diamonds", "Eternal Ornaments", "Sunrise Jewels",
    "Moonstone Jewellery", "Radiance Gold", "Phoenix Jewels", "Lotus Ornaments",
    "Sovereign Gold", "Imperial Jewels", "Majestic Ornaments", "Crown Jewellers",
    "Platinum Palace", "Diamond Dynasty", "Gold Rush Jewellers", "Treasure Chest Gems",
    "Silver Lining Jewels", "Precious Moments", "Fine Cuts Diamonds", "Artisan Gold",
    "Craftsmen Jewellery", "Bespoke Gems", "Elite Ornaments", "Premier Jewels",
    "Grandeur Gold", "Opulence Ornaments",
]

ACTIVITY_TYPES = ["call", "email", "meeting", "site_visit", "whatsapp", "demo", "note"]
ACTIVITY_SUBJECTS = {
    "call": ["Follow-up call", "Introductory call", "Pricing discussion", "Requirement gathering",
             "Post-meeting follow-up", "Closing call", "Feedback call"],
    "email": ["Product catalogue sent", "Quote shared", "Proposal email", "Follow-up email",
               "Meeting invitation", "Thank you email", "Contract sent"],
    "meeting": ["In-person product showcase", "Boardroom presentation", "Factory visit",
                "Exhibition meeting", "Annual review meeting"],
    "site_visit": ["Store visit", "Warehouse inspection", "Exhibition booth"],
    "whatsapp": ["Catalogue shared on WhatsApp", "Quick follow-up", "Image samples sent"],
    "demo": ["Product demo at showroom", "Virtual demo session", "Sample trial"],
    "note": ["Internal note added", "CRM update", "Observation logged"],
}

LOST_REASONS = [
    "Price too high", "Chose competitor", "Budget constraints", "No longer interested",
    "Went with existing supplier", "Requirements changed", "Decision delayed indefinitely",
    "Credit terms not accepted",
]

REWORK_INSTRUCTIONS = [
    "Please reduce discount to within approved limits.",
    "Verify customer GST details before resubmitting.",
    "Attach supporting quotation from customer.",
    "Recalculate gold rate based on today's market price.",
    "Get manager sign-off on revised terms.",
]

APPROVAL_NOTES = [
    "Approved as per standard policy.",
    "High-value order — verified customer creditworthiness.",
    "Discount within acceptable range for this customer tier.",
    "Escalated to director for final sign-off.",
    "Conditionally approved pending payment guarantee.",
    "Rejected — discount exceeds allowed limit.",
    "Rework needed — pricing discrepancy found.",
]

TAGS_POOL = ["hot", "vip", "bridal", "festive", "bulk", "repeat", "first-time", "premium",
             "discount-sensitive", "high-value", "follow-up", "stale"]

AUDIT_ACTIONS = ["created", "updated", "status_changed", "assigned", "reassigned",
                 "approved", "rejected", "escalated", "activated", "deactivated"]


async def seed():
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    async with AsyncSessionLocal() as db:
        existing = await db.execute(select(Tenant).where(Tenant.slug == "demo-large"))
        if existing.scalar_one_or_none():
            print("demo-large tenant already exists. Skipping.")
            return

        pw = hash_password("demo123")

        # ── TENANT ───────────────────────────────────────────────────────────
        tenant = Tenant(
            id=uuid.uuid4(), name="StackLogix Demo — Jewels India Ltd.", slug="demo-large",
            settings={
                "currency": "INR", "timezone": "Asia/Kolkata",
                "sla_assignment_hours": 4, "sla_response_hours": 8,
                "business_hours": {"start": 9, "end": 18, "days": [0,1,2,3,4,5]},
                "max_discount_pct": 15, "escalation_hours": 24,
            },
        )
        db.add(tenant)
        await db.flush()
        tid = tenant.id

        # ── USERS ────────────────────────────────────────────────────────────
        admin = User(tenant_id=tid, email="admin@jewels.com", password_hash=pw,
                     full_name="Rajesh Kumar", role="admin")
        director = User(tenant_id=tid, email="director@jewels.com", password_hash=pw,
                        full_name="Priya Sharma", role="sales_director")
        mgr_users = [
            User(tenant_id=tid, email="manager1@jewels.com", password_hash=pw,
                 full_name="Amit Patel", role="sales_manager"),
            User(tenant_id=tid, email="manager2@jewels.com", password_hash=pw,
                 full_name="Neha Gupta", role="sales_manager"),
            User(tenant_id=tid, email="manager3@jewels.com", password_hash=pw,
                 full_name="Suresh Reddy", role="sales_manager"),
        ]
        hunter_users = [
            User(tenant_id=tid, email=f"hunter{i+1}@jewels.com", password_hash=pw,
                 full_name=name, role="sales_hunter")
            for i, name in enumerate(HUNTER_NAMES)
        ]
        for u in [admin, director] + mgr_users + hunter_users:
            db.add(u)
        await db.flush()

        # ── MANAGERS ─────────────────────────────────────────────────────────
        managers = [
            SalesManager(tenant_id=tid, user_id=mgr_users[0].id, region="North & West",
                         business_unit="Retail", approval_limit=1_000_000, discount_approval_limit=15),
            SalesManager(tenant_id=tid, user_id=mgr_users[1].id, region="South",
                         business_unit="Wholesale", approval_limit=2_000_000, discount_approval_limit=20),
            SalesManager(tenant_id=tid, user_id=mgr_users[2].id, region="East & Central",
                         business_unit="Distribution", approval_limit=1_500_000, discount_approval_limit=18),
        ]
        for m in managers:
            db.add(m)
        await db.flush()

        # ── HUNTERS ───────────────────────────────────────────────────────────
        specs_pool = [
            ["rings", "necklaces"], ["earrings", "bangles"], ["necklaces", "pendants"],
            ["rings", "bangles"], ["earrings", "pendants"], ["necklaces", "rings"],
            ["bangles", "pendants"], ["rings", "earrings"], ["necklaces", "bangles"],
            ["pendants", "rings"], ["earrings", "necklaces"], ["bangles", "rings"],
        ]
        hunter_cities = [
            "Delhi", "New Delhi", "Jaipur", "Jodhpur",
            "Mumbai", "Pune", "Surat", "Ahmedabad",
            "Kolkata", "Lucknow", "Bangalore", "Chennai",
        ]
        hunters = []
        for i, u in enumerate(hunter_users):
            mgr = managers[i % 3]
            h = Hunter(
                tenant_id=tid, user_id=u.id, manager_id=mgr.id,
                employee_code=f"SH{100+i}", specializations=specs_pool[i],
                max_active_leads=40,
                base_city=hunter_cities[i % len(hunter_cities)],
            )
            db.add(h)
            hunters.append(h)
        await db.flush()

        # ── TERRITORIES ───────────────────────────────────────────────────────
        territory_data = [
            ("North Delhi", "NDEL", "Delhi NCR"),
            ("South Delhi", "SDEL", "Delhi NCR"),
            ("Mumbai Metro", "MUM", "Maharashtra"),
            ("Pune Region", "PUN", "Maharashtra"),
            ("Bangalore Urban", "BLR", "Karnataka"),
            ("Chennai & TN", "CHN", "Tamil Nadu"),
            ("Rajasthan", "RAJ", "Rajasthan"),
            ("Gujarat", "GUJ", "Gujarat"),
        ]
        territories = []
        for name, code, region in territory_data:
            t = Territory(tenant_id=tid, name=name, code=code, region=region, is_active=True)
            db.add(t)
            territories.append(t)
        await db.flush()

        # Territory assignments — including historical (expired) ones for traceability
        for i, t in enumerate(territories):
            # Historical assignment (expired 60 days ago)
            old_hunter = hunters[(i + 3) % len(hunters)]
            db.add(TerritoryAssignment(
                tenant_id=tid, territory_id=t.id, hunter_id=old_hunter.id,
                ownership_type="exclusive",
                effective_from=date(2024, 1, 1),
                effective_to=date(2024, 10, 31),
                assigned_by=mgr_users[i % 3].id,
            ))
            # Current assignment
            curr_hunter = hunters[i % len(hunters)]
            db.add(TerritoryAssignment(
                tenant_id=tid, territory_id=t.id, hunter_id=curr_hunter.id,
                ownership_type="exclusive" if i % 3 != 0 else "shared",
                effective_from=date(2024, 11, 1),
                assigned_by=mgr_users[i % 3].id,
            ))
        await db.flush()

        # ── STORES ────────────────────────────────────────────────────────────
        store_data = [
            ("Jewels India - Connaught Place", "CP01", "retail", "New Delhi", territories[0].id),
            ("Jewels India - Karol Bagh", "KB01", "retail", "New Delhi", territories[0].id),
            ("Jewels India - South Ex", "SEX01", "retail", "New Delhi", territories[1].id),
            ("Jewels India - Bandra", "MUM01", "retail", "Mumbai", territories[2].id),
            ("Jewels India - Juhu", "MUM02", "retail", "Mumbai", territories[2].id),
            ("Jewels India - Lower Parel", "MUM03", "wholesale", "Mumbai", territories[2].id),
            ("Jewels India - Koregaon Park", "PUN01", "retail", "Pune", territories[3].id),
            ("Jewels India - Indiranagar", "BLR01", "retail", "Bangalore", territories[4].id),
            ("Jewels India - Koramangala", "BLR02", "retail", "Bangalore", territories[4].id),
            ("Jewels India - HSR Layout", "BLR03", "wholesale", "Bangalore", territories[4].id),
            ("Jewels India - Anna Nagar", "CHN01", "retail", "Chennai", territories[5].id),
            ("Jewels India - T Nagar", "CHN02", "retail", "Chennai", territories[5].id),
            ("Jewels India - Jaipur Central", "JAI01", "retail", "Jaipur", territories[6].id),
            ("Jewels India - Jodhpur", "JOD01", "retail", "Jodhpur", territories[6].id),
            ("Jewels India - Ahmedabad", "AHM01", "retail", "Ahmedabad", territories[7].id),
            ("Jewels India - Surat Diamond Hub", "SUR01", "wholesale", "Surat", territories[7].id),
            ("Jewels India Online Store", "ONL01", "online", "Pan India", territories[0].id),
            ("Jewels India - Lucknow", "LKO01", "retail", "Lucknow", territories[0].id),
            ("Jewels India - Hyderabad", "HYD01", "retail", "Hyderabad", territories[5].id),
            ("Jewels India - Kolkata", "KOL01", "retail", "Kolkata", territories[3].id),
        ]
        stores = []
        for name, code, channel, city, ter_id in store_data:
            s = Store(tenant_id=tid, territory_id=ter_id, name=name, code=code,
                      channel=channel, city=city, is_active=True)
            db.add(s)
            stores.append(s)
        await db.flush()

        # Store assignments with history
        for i, s in enumerate(stores):
            hunter = hunters[i % len(hunters)]
            db.add(StoreAssignment(
                tenant_id=tid, store_id=s.id, hunter_id=hunter.id,
                ownership_type="exclusive",
                effective_from=date(2024, 11, 1),
                assigned_by=mgr_users[i % 3].id,
            ))
        await db.flush()

        # ── CUSTOMERS ─────────────────────────────────────────────────────────
        cust_types = ["retailer", "wholesaler", "distributor", "retailer", "wholesaler"]
        price_tiers = ["standard", "premium", "gold", "standard", "platinum"]
        customers = []
        for i, name in enumerate(COMPANY_NAMES):
            ctype = cust_types[i % 5]
            credit = [200_000, 1_500_000, 4_000_000, 500_000, 8_000_000][i % 5]
            c = Customer(
                tenant_id=tid,
                customer_code=f"CUST{2001+i}",
                customer_name=name,
                customer_type=ctype,
                price_tier=price_tiers[i % 5],
                margin_pct=rnd(8, 18),
                city=CITIES[i % len(CITIES)],
                state=STATES[i % len(STATES)],
                gst_number=f"{20+i%30:02d}AABC{name[:2].upper()}{1000+i}Z{i%9+1}",
                credit_limit=credit,
                credit_days=[15, 30, 45, 60][i % 4],
                outstanding_balance=round(credit * random.uniform(0.1, 0.6), 2),
                contact_person=f"Mr. {name.split()[0]}",
                phone=f"+91 9{i%9}{i:06d}",
                email=f"contact@{name.lower().replace(' ', '').replace('.', '')[:15]}.com",
                assigned_hunter_id=hunters[i % len(hunters)].id,
                assigned_manager_id=managers[i % 3].id,
                territory_id=territories[i % len(territories)].id,
                store_id=stores[i % len(stores)].id,
                status="active",
            )
            db.add(c)
            customers.append(c)
        await db.flush()

        # Account assignments with history
        for i, c in enumerate(customers[:20]):
            old_hunter = hunters[(i + 5) % len(hunters)]
            db.add(AccountAssignment(
                tenant_id=tid, customer_id=c.id, hunter_id=old_hunter.id,
                ownership_type="exclusive",
                effective_from=date(2024, 1, 1),
                effective_to=date(2024, 9, 30),
                assigned_by=mgr_users[i % 3].id,
            ))
        await db.flush()

        # ── PRODUCT CATEGORIES ────────────────────────────────────────────────
        cat_names = ["Rings", "Necklaces", "Earrings", "Bangles", "Pendants",
                     "Bracelets", "Anklets", "Nose Pins"]
        categories = []
        for cname in cat_names:
            cat = ProductCategory(tenant_id=tid, name=cname)
            db.add(cat)
            categories.append(cat)
        await db.flush()

        # ── PRODUCTS ──────────────────────────────────────────────────────────
        prod_data = [
            ("Radiance Solitaire Ring", "RSR-001", 0, "engagement", "female", 85000),
            ("Eternal Band", "EB-002", 0, "wedding", "unisex", 45000),
            ("Men's Signet Ring", "MSR-003", 0, "daily", "male", 55000),
            ("Floral Diamond Ring", "FDR-004", 0, "festive", "female", 72000),
            ("Royal Heritage Necklace", "RHN-005", 1, "bridal", "female", 250000),
            ("Kundan Choker Set", "KCS-006", 1, "festive", "female", 185000),
            ("Polki Necklace", "PNK-007", 1, "bridal", "female", 350000),
            ("Diamond Layered Necklace", "DLN-008", 1, "daily", "female", 120000),
            ("Diamond Drop Earrings", "DDE-009", 2, "daily", "female", 38000),
            ("Chandelier Gold Earrings", "CGE-010", 2, "party", "female", 65000),
            ("Temple Stud Earrings", "TSE-011", 2, "traditional", "female", 48000),
            ("Jhumka Earrings", "JHU-012", 2, "festive", "female", 42000),
            ("Classic Gold Bangle Set", "CGB-013", 3, "daily", "female", 128000),
            ("Diamond Studded Bangle", "DSB-014", 3, "festive", "female", 210000),
            ("Antique Bangle Pair", "ABP-015", 3, "traditional", "female", 95000),
            ("Heart Pendant", "HPD-016", 4, "gifting", "female", 28000),
            ("Star Diamond Pendant", "SDP-017", 4, "daily", "female", 45000),
            ("Mangalsutra Pendant", "MSP-018", 4, "wedding", "female", 78000),
            ("Om Pendant", "OMP-019", 4, "religious", "male", 32000),
            ("Diamond Tennis Bracelet", "DTB-020", 5, "party", "female", 155000),
            ("Gold Chain Bracelet", "GCB-021", 5, "daily", "unisex", 55000),
            ("Charm Bracelet", "CHB-022", 5, "gifting", "female", 38000),
            ("Gold Anklet Pair", "GAP-023", 6, "daily", "female", 22000),
            ("Diamond Anklet", "DAN-024", 6, "festive", "female", 48000),
            ("Tiny Nose Pin", "TNP-025", 7, "daily", "female", 8000),
            ("Diamond Nose Stud", "DNS-026", 7, "daily", "female", 18000),
            ("Bridal Ring Set", "BRS-027", 0, "bridal", "female", 320000),
            ("Kids Gold Ring", "KGR-028", 0, "gifting", "kids", 15000),
            ("Emerald Ring", "EMR-029", 0, "festive", "female", 95000),
            ("Ruby Necklace", "RUB-030", 1, "festive", "female", 275000),
        ]
        products = []
        for pname, code, cat_idx, occasion, gender, price in prod_data:
            status = "active" if random.random() > 0.1 else "inactive"
            p = Product(
                tenant_id=tid, design_code=code, product_name=pname,
                category_id=categories[cat_idx].id,
                occasion=occasion, gender=gender, status=status,
                is_sellable=True, created_by=admin.id,
            )
            db.add(p)
            products.append(p)
        await db.flush()

        # Audit logs for product creates
        for p in products:
            db.add(AuditLog(
                tenant_id=tid, user_id=admin.id, action="created",
                entity_type="product", entity_id=p.id,
                new_values={"product_name": p.product_name, "status": p.status},
                created_at=days_ago(random.randint(30, 180)),
            ))
        # A few product updates
        for p in random.sample(products, 8):
            db.add(AuditLog(
                tenant_id=tid, user_id=mgr_users[0].id, action="updated",
                entity_type="product", entity_id=p.id,
                old_values={"status": "inactive"},
                new_values={"status": "active"},
                created_at=days_ago(random.randint(5, 30)),
            ))

        # Product variants (18K + 22K for each)
        for p, (_, code, _, _, _, price) in zip(products, prod_data):
            for karat in ["18K", "22K"]:
                wt = round(price / 7000 * 0.7, 2)
                rate = 6200 if karat == "22K" else 5200
                db.add(ProductVariant(
                    tenant_id=tid, product_id=p.id, variant_sku=f"{code}-{karat}",
                    karat=karat, metal_type="gold",
                    gross_weight_gm=wt, metal_weight_gm=round(wt * 0.85, 2),
                    finding_weight_gm=round(wt * 0.15, 2),
                    gold_rate_per_gm=rate,
                    gold_amount=round(wt * 0.85 * rate, 2),
                    diamond_quality="VS-GH", total_carats=round(price / 90000, 2),
                    diamond_amount=round(price * 0.28, 2),
                    making_charges=round(price * 0.12, 2),
                    base_price=price,
                    selling_price=round(price * 1.15, 2),
                ))
            # Stone details for diamond products
            if "diamond" in p.product_name.lower() or "solitaire" in p.product_name.lower():
                db.add(ProductStoneDetail(
                    tenant_id=tid, product_id=p.id,
                    stone_type="diamond",
                    stone_shape=random.choice(["round", "princess", "oval", "cushion"]),
                    pieces=random.randint(1, 20),
                    carats_total=round(random.uniform(0.1, 2.5), 2),
                    clarity=random.choice(["VS1", "VS2", "VVS1", "SI1"]),
                    color=random.choice(["D", "E", "F", "G", "H"]),
                    setting_type=random.choice(["prong", "bezel", "pave", "channel"]),
                    rate_per_carat=round(random.uniform(50000, 150000), 2),
                    diamond_amount=round(random.uniform(5000, 200000), 2),
                ))
        await db.flush()

        # ── PRICE LISTS ───────────────────────────────────────────────────────
        pl_retail = PriceList(tenant_id=tid, name="Retail 2024-25", currency="INR",
                              effective_from=date(2024, 4, 1), effective_to=date(2025, 3, 31),
                              is_default=True, is_active=True, created_by=admin.id)
        pl_wholesale = PriceList(tenant_id=tid, name="Wholesale 2024-25", currency="INR",
                                 effective_from=date(2024, 4, 1), effective_to=date(2025, 3, 31),
                                 is_default=False, is_active=True, created_by=admin.id)
        pl_export = PriceList(tenant_id=tid, name="Export USD 2024-25", currency="USD",
                              effective_from=date(2024, 4, 1), effective_to=date(2025, 3, 31),
                              is_default=False, is_active=True, created_by=admin.id)
        for pl in [pl_retail, pl_wholesale, pl_export]:
            db.add(pl)
        await db.flush()

        # ── DISCOUNT RULES ────────────────────────────────────────────────────
        discount_rules = [
            DiscountRule(tenant_id=tid, name="Volume Discount 5+", rule_type="volume",
                         conditions={"min_quantity": 5}, discount_type="percentage",
                         discount_value=5, max_discount_pct=10, priority=10,
                         effective_from=date(2024, 1, 1), created_by=mgr_users[0].id),
            DiscountRule(tenant_id=tid, name="Wholesaler Tier Discount", rule_type="customer_tier",
                         scope_type="customer_type", conditions={"customer_type": "wholesaler"},
                         discount_type="percentage", discount_value=8, max_discount_pct=12,
                         requires_approval_above_pct=10, priority=20,
                         effective_from=date(2024, 1, 1), created_by=mgr_users[0].id),
            DiscountRule(tenant_id=tid, name="Diwali Seasonal Discount", rule_type="seasonal",
                         conditions={"season": "diwali"}, discount_type="percentage",
                         discount_value=10, max_discount_pct=15, priority=30,
                         requires_approval_above_pct=10,
                         effective_from=date(2024, 10, 1), effective_to=date(2024, 11, 15),
                         created_by=mgr_users[1].id),
            DiscountRule(tenant_id=tid, name="New Customer Onboarding", rule_type="manual",
                         conditions={"customer_age_days_max": 30}, discount_type="percentage",
                         discount_value=3, max_discount_pct=5, priority=5,
                         effective_from=date(2024, 1, 1), created_by=admin.id),
            DiscountRule(tenant_id=tid, name="Distributor Premium Discount", rule_type="customer_tier",
                         scope_type="customer_type", conditions={"customer_type": "distributor"},
                         discount_type="percentage", discount_value=12, max_discount_pct=18,
                         requires_approval_above_pct=12, priority=25,
                         effective_from=date(2024, 1, 1), created_by=mgr_users[1].id),
            DiscountRule(tenant_id=tid, name="Year-End Clearance", rule_type="seasonal",
                         conditions={"period": "year_end"}, discount_type="flat",
                         discount_value=5000, priority=40,
                         effective_from=date(2024, 3, 1), effective_to=date(2024, 3, 31),
                         created_by=mgr_users[2].id),
        ]
        for dr in discount_rules:
            db.add(dr)
        await db.flush()

        # ── APPROVAL RULES ────────────────────────────────────────────────────
        db.add(ApprovalRule(tenant_id=tid, name="High Value Order (>5L)", rule_type="order_value",
                            condition={"field": "total_amount", "operator": "gt", "value": 500_000},
                            required_role="sales_manager", priority=10))
        db.add(ApprovalRule(tenant_id=tid, name="Discount > 10%", rule_type="discount_pct",
                            condition={"field": "discount_pct", "operator": "gt", "value": 10},
                            required_role="sales_manager", priority=20))
        db.add(ApprovalRule(tenant_id=tid, name="Very High Value (>20L)", rule_type="order_value",
                            condition={"field": "total_amount", "operator": "gt", "value": 2_000_000},
                            required_role="sales_director", priority=5))
        db.add(ApprovalRule(tenant_id=tid, name="New Customer First Order", rule_type="customer",
                            condition={"field": "order_count", "operator": "lte", "value": 1},
                            required_role="sales_manager", priority=30))
        await db.flush()

        # ── LEADS ─────────────────────────────────────────────────────────────
        STAGE_FLOWS = {
            "new": [],
            "contacted": ["new"],
            "qualified": ["new", "contacted"],
            "proposal": ["new", "contacted", "qualified"],
            "negotiation": ["new", "contacted", "qualified", "proposal"],
            "won": ["new", "contacted", "qualified", "proposal", "negotiation"],
            "lost": ["new", "contacted", "qualified"],
        }
        stage_dist = (
            ["new"] * 15 + ["contacted"] * 12 + ["qualified"] * 10 +
            ["proposal"] * 12 + ["negotiation"] * 8 +
            ["won"] * 20 + ["lost"] * 13 + ["new"] * 10
        )
        sources = ["website", "referral", "walk_in", "import", "manual", "exhibition", "partner"]
        priorities = ["low"] * 10 + ["medium"] * 35 + ["high"] * 35 + ["urgent"] * 20

        leads = []
        for i in range(100):
            final_stage = stage_dist[i % len(stage_dist)]
            created_dt = days_ago(random.randint(1, 120), jitter_hours=12)
            hunter = hunters[i % len(hunters)] if final_stage != "new" or i > 60 else None
            cust = customers[i % len(customers)] if random.random() > 0.4 else None
            priority = random.choice(priorities)
            tags = random.sample(TAGS_POOL, random.randint(0, 3))
            est_val = round(random.uniform(30_000, 800_000), 2)

            lead = Lead(
                tenant_id=tid,
                source=random.choice(sources),
                contact_name=f"{COMPANY_NAMES[i % len(COMPANY_NAMES)].split()[0]} Proprietor",
                company_name=COMPANY_NAMES[i % len(COMPANY_NAMES)],
                contact_email=f"lead{i+1}@{COMPANY_NAMES[i % len(COMPANY_NAMES)].lower().replace(' ', '')[:10]}.com",
                contact_phone=f"+91 9{i%9}{i:06d}",
                location_city=CITIES[i % len(CITIES)],
                location_state=STATES[i % len(STATES)],
                stage=final_stage,
                priority=priority,
                estimated_value=est_val,
                product_interest=[categories[i % len(categories)].name,
                                   categories[(i+1) % len(categories)].name],
                assigned_hunter_id=hunter.id if hunter else None,
                assigned_at=created_dt + timedelta(hours=random.uniform(0.5, 5)) if hunter else None,
                assigned_by=mgr_users[i % 3].id if hunter else None,
                territory_id=territories[i % len(territories)].id,
                store_id=stores[i % len(stores)].id,
                customer_id=cust.id if cust else None,
                assignment_sla_deadline=created_dt + timedelta(hours=4),
                first_response_sla_deadline=(created_dt + timedelta(hours=12)) if hunter else None,
                first_responded_at=(created_dt + timedelta(hours=random.uniform(1, 10))) if hunter and random.random() > 0.2 else None,
                qualified_at=(created_dt + timedelta(days=random.randint(1, 5))) if final_stage in ["qualified", "proposal", "negotiation", "won", "lost"] else None,
                won_at=(created_dt + timedelta(days=random.randint(5, 30))) if final_stage == "won" else None,
                lost_at=(created_dt + timedelta(days=random.randint(2, 15))) if final_stage == "lost" else None,
                lost_reason=random.choice(LOST_REASONS) if final_stage == "lost" else None,
                duplicate_flag=random.random() < 0.05,
                notes=f"Lead from {random.choice(sources)} channel. Follow-up required." if random.random() > 0.5 else None,
                tags=tags,
                created_by=admin.id if i % 5 == 0 else hunter_users[i % len(hunter_users)].id,
                created_at=created_dt,
                updated_at=created_dt + timedelta(days=random.randint(0, 5)),
            )
            db.add(lead)
            leads.append(lead)
        await db.flush()

        # Lead assignment history (ownership transfers for traceability)
        for i, lead in enumerate(leads):
            if lead.assigned_hunter_id is None:
                continue
            # Initial assignment
            db.add(LeadAssignment(
                tenant_id=tid, lead_id=lead.id,
                hunter_id=hunters[(i + 4) % len(hunters)].id,
                assigned_by=mgr_users[i % 3].id,
                assignment_type="auto",
                transfer_mode="full",
                reason="Initial auto-assignment based on territory",
                assigned_at=lead.created_at + timedelta(hours=1),
                unassigned_at=lead.created_at + timedelta(days=random.randint(2, 10)) if i % 4 == 0 else None,
                is_current=False if i % 4 == 0 else True,
            ))
            # Reassignment for ~25% of leads
            if i % 4 == 0:
                db.add(LeadAssignment(
                    tenant_id=tid, lead_id=lead.id,
                    hunter_id=lead.assigned_hunter_id,
                    assigned_by=mgr_users[i % 3].id,
                    assignment_type="reassign",
                    transfer_mode="full",
                    reason=random.choice([
                        "Previous hunter on leave",
                        "Territory restructure",
                        "Customer preference",
                        "Load balancing",
                        "Specialization match",
                    ]),
                    assigned_at=lead.created_at + timedelta(days=random.randint(3, 12)),
                    is_current=True,
                ))

        # Lead stage history
        for i, lead in enumerate(leads):
            if not lead.assigned_hunter_id:
                continue
            flow = STAGE_FLOWS.get(lead.stage, [])
            prev = None
            t = lead.created_at + timedelta(hours=2)
            changed_by = hunter_users[i % len(hunter_users)].id
            for stage in flow:
                db.add(LeadStageHistory(
                    tenant_id=tid, lead_id=lead.id,
                    from_stage=prev, to_stage=stage,
                    changed_by=changed_by,
                    reason=f"Progressed to {stage} stage",
                    created_at=t,
                ))
                prev = stage
                t += timedelta(days=random.randint(1, 5))
            # Final stage
            db.add(LeadStageHistory(
                tenant_id=tid, lead_id=lead.id,
                from_stage=prev, to_stage=lead.stage,
                changed_by=changed_by,
                reason=("Won the deal!" if lead.stage == "won"
                        else f"Lost — {lead.lost_reason}" if lead.stage == "lost"
                        else f"Advanced to {lead.stage}"),
                created_at=t,
            ))

        # Lead activities (calls, emails, meetings, notes)
        for i, lead in enumerate(leads):
            if not lead.assigned_hunter_id:
                continue
            n_activities = random.randint(1, 6)
            act_time = lead.created_at + timedelta(hours=3)
            user_id = hunter_users[i % len(hunter_users)].id
            for j in range(n_activities):
                atype = random.choice(ACTIVITY_TYPES)
                subj = random.choice(ACTIVITY_SUBJECTS[atype])
                completed = act_time + timedelta(hours=random.uniform(0.5, 2))
                db.add(LeadActivity(
                    tenant_id=tid, lead_id=lead.id, user_id=user_id,
                    activity_type=atype, subject=subj,
                    body=f"Detailed notes: {subj}. Customer showed {'strong' if random.random() > 0.5 else 'moderate'} interest.",
                    scheduled_at=act_time,
                    completed_at=completed if random.random() > 0.2 else None,
                    created_at=act_time,
                ))
                act_time += timedelta(days=random.randint(1, 4))

        # Lead audit logs
        for lead in random.sample(leads, 40):
            db.add(AuditLog(
                tenant_id=tid, user_id=admin.id, action="created",
                entity_type="lead", entity_id=lead.id,
                new_values={"stage": "new", "source": lead.source},
                created_at=lead.created_at,
            ))
        for lead in random.sample(leads, 30):
            db.add(AuditLog(
                tenant_id=tid, user_id=mgr_users[0].id, action="assigned",
                entity_type="lead", entity_id=lead.id,
                old_values={"assigned_hunter_id": None},
                new_values={"assigned_hunter_id": str(lead.assigned_hunter_id)},
                created_at=lead.created_at + timedelta(hours=2),
            ))

        # Lead comments
        comment_texts = [
            "Customer is very interested in the bridal collection.",
            "Need to follow up next week regarding pricing.",
            "Customer requested a sample catalogue.",
            "High chance of conversion — budget confirmed.",
            "Competitor offering lower price; need to match.",
            "Customer wants delivery before Diwali.",
            "Credit verification pending from finance.",
            "Demo scheduled for next Monday.",
        ]
        for lead in random.sample(leads, 50):
            n_comments = random.randint(1, 3)
            for j in range(n_comments):
                db.add(Comment(
                    tenant_id=tid, entity_type="lead", entity_id=lead.id,
                    user_id=random.choice(hunter_users + mgr_users).id,
                    comment=random.choice(comment_texts),
                    comment_type=random.choice(["note", "action", "observation"]),
                    created_at=lead.created_at + timedelta(days=random.randint(0, 10)),
                ))
        await db.flush()

        # ── ORDERS ────────────────────────────────────────────────────────────
        order_statuses = (
            ["submitted"] * 5 + ["pending_approval"] * 12 + ["approved"] * 16 +
            ["rejected"] * 5 + ["rework"] * 4 + ["confirmed"] * 8 + ["draft"] * 5
        )
        orders = []
        for i in range(55):
            status = order_statuses[i % len(order_statuses)]
            o_date = days_ago(random.randint(1, 90)).date()
            total = round(random.uniform(80_000, 2_500_000), 2)
            disc_pct = round(random.uniform(0, 18), 2)
            disc_amt = round(total * disc_pct / 100, 2)
            hunter = hunters[i % len(hunters)]
            o = Order(
                tenant_id=tid,
                order_number=f"SO-2025-{2001+i}",
                order_date=o_date,
                customer_id=customers[i % len(customers)].id,
                hunter_id=hunter.id,
                store_id=stores[i % len(stores)].id,
                territory_id=territories[i % len(territories)].id,
                order_type=random.choice(["standard", "bulk", "custom", "repeat"]),
                status=status,
                total_amount=total,
                total_discount=disc_amt,
                currency="INR",
                submitted_at=NOW - timedelta(days=random.randint(1, 30)) if status != "draft" else None,
                approved_at=NOW - timedelta(days=random.randint(0, 10)) if status in ["approved", "confirmed"] else None,
                created_by=hunter_users[i % len(hunter_users)].id,
            )
            db.add(o)
            orders.append(o)
        await db.flush()

        # Order lines and pricing
        for i, o in enumerate(orders):
            p = products[i % len(products)]
            qty = random.randint(1, 4)
            base = prod_data[i % len(prod_data)][5]
            ol = OrderLine(
                tenant_id=tid, order_id=o.id, product_id=p.id,
                variant_sku=f"{prod_data[i % len(prod_data)][1]}-22K",
                quantity=qty, item_status="active",
            )
            db.add(ol)
            await db.flush()

            wt = round(base / 7000 * 0.7, 2)
            db.add(OrderLineGold(
                tenant_id=tid, order_line_id=ol.id, gold_kt="22K",
                gold_rate_per_gm=6200,
                metal_weight_per_unit=wt,
                gross_weight_per_unit=round(wt / 0.85, 2),
                gold_amount_per_unit=round(wt * 6200, 2),
            ))
            db.add(OrderLinePricing(
                tenant_id=tid, order_line_id=ol.id,
                gold_amount_per_unit=round(base * 0.5, 2),
                making_charges_per_unit=round(base * 0.12, 2),
                diamond_amount_per_unit=round(base * 0.28, 2),
                base_price_per_unit=base,
                margin_pct=rnd(10, 20),
                selling_price_per_unit=round(base * 1.15, 2),
                line_total=round(base * 1.15 * qty, 2),
            ))

        # Order audit logs
        for o in orders:
            db.add(AuditLog(
                tenant_id=tid, user_id=o.created_by, action="created",
                entity_type="order", entity_id=o.id,
                new_values={"order_number": o.order_number, "status": "draft", "total": float(o.total_amount or 0)},
                created_at=NOW - timedelta(days=random.randint(5, 60)),
            ))
        for o in random.sample(orders, 30):
            db.add(AuditLog(
                tenant_id=tid, user_id=o.created_by, action="status_changed",
                entity_type="order", entity_id=o.id,
                old_values={"status": "draft"},
                new_values={"status": o.status},
                created_at=NOW - timedelta(days=random.randint(1, 20)),
            ))

        # Order comments
        for o in random.sample(orders, 25):
            db.add(Comment(
                tenant_id=tid, entity_type="order", entity_id=o.id,
                user_id=random.choice(hunter_users + mgr_users).id,
                comment=random.choice([
                    "Customer confirmed delivery address.",
                    "Special packaging requested for gift.",
                    "Revised gold rate applied.",
                    "Customer expects delivery within 7 days.",
                    "Hallmarking certificate to be included.",
                ]),
                comment_type="note",
                created_at=NOW - timedelta(days=random.randint(0, 15)),
            ))
        await db.flush()

        # ── APPROVALS ─────────────────────────────────────────────────────────
        approval_statuses_for_orders = {
            "pending_approval": ("pending", None),
            "approved": ("approved", mgr_users[0].id),
            "rejected": ("rejected", mgr_users[1].id),
            "rework": ("rework", mgr_users[2].id),
            "confirmed": ("approved", mgr_users[0].id),
        }
        approvals = []
        for o in orders:
            if o.status not in approval_statuses_for_orders:
                continue
            ap_status, decider = approval_statuses_for_orders[o.status]
            is_escalated = o.status == "pending_approval" and random.random() > 0.7
            ap = Approval(
                tenant_id=tid, entity_type="order", entity_id=o.id,
                requested_by=o.created_by,
                assigned_to=mgr_users[0].id,
                status=ap_status,
                submitted_data={
                    "order_number": o.order_number,
                    "total": float(o.total_amount or 0),
                    "discount_pct": float(o.total_discount / o.total_amount * 100) if o.total_amount else 0,
                    "customer_id": str(o.customer_id),
                },
                decided_by=decider,
                decided_at=NOW - timedelta(days=random.randint(0, 5)) if decider else None,
                decision_notes=random.choice(APPROVAL_NOTES) if decider else None,
                rework_instructions=random.choice(REWORK_INSTRUCTIONS) if ap_status == "rework" else None,
                escalated_to=director.id if is_escalated else None,
                escalated_at=NOW - timedelta(days=random.randint(0, 2)) if is_escalated else None,
            )
            db.add(ap)
            approvals.append(ap)
        await db.flush()

        # Approval comments
        comment_pool = [
            "Verified customer credit limit — within range.",
            "Gold rate locked at today's market rate.",
            "Please attach customer PO before final approval.",
            "Discount seems high for this customer tier.",
            "Director has been informed for final sign-off.",
            "Customer is a repeat buyer — approve as exception.",
            "Need revised invoice from hunter.",
            "Checked with finance — credit is clear.",
        ]
        for ap in approvals:
            n = random.randint(1, 3)
            t = NOW - timedelta(days=random.randint(1, 10))
            for _ in range(n):
                db.add(ApprovalComment(
                    tenant_id=tid, approval_id=ap.id,
                    user_id=random.choice(mgr_users + [director]).id,
                    comment=random.choice(comment_pool),
                    created_at=t,
                ))
                t += timedelta(hours=random.randint(1, 24))
        await db.flush()

        # ── PERFORMANCE SNAPSHOTS ─────────────────────────────────────────────
        for h in hunters:
            leads_h = [l for l in leads if l.assigned_hunter_id == h.id]
            won = [l for l in leads_h if l.stage == "won"]
            revenue = sum(l.estimated_value or 0 for l in won)
            for period_type, offset in [("monthly", 30), ("quarterly", 90)]:
                db.add(PerformanceSnapshot(
                    tenant_id=tid, hunter_id=h.id,
                    period_type=period_type,
                    period_start=(NOW - timedelta(days=offset)).replace(tzinfo=None),
                    period_end=NOW.replace(tzinfo=None),
                    leads_assigned=len(leads_h),
                    leads_contacted=len([l for l in leads_h if l.stage not in ["new"]]),
                    leads_qualified=len([l for l in leads_h if l.stage in ["qualified", "proposal", "negotiation", "won"]]),
                    leads_won=len(won),
                    leads_lost=len([l for l in leads_h if l.stage == "lost"]),
                    total_revenue=revenue,
                    avg_deal_size=revenue / len(won) if won else 0,
                    avg_response_time_hours=rnd(1.5, 8.0),
                    sla_compliance_pct=rnd(60, 100),
                    conversion_rate_pct=round(len(won) / len(leads_h) * 100, 1) if leads_h else 0,
                    order_rejection_rate=rnd(0, 15),
                    discount_usage_avg_pct=rnd(3, 12),
                    stale_lead_ratio=rnd(0, 25),
                ))
        await db.flush()

        # ── NOTIFICATIONS ─────────────────────────────────────────────────────
        notif_data = [
            (mgr_users[0].id, "sla_breach", "5 leads have breached assignment SLA (>4h)", "critical", "lead"),
            (mgr_users[0].id, "approval_needed", "SO-2025-2008 requires urgent approval", "warning", "order"),
            (mgr_users[1].id, "approval_needed", "4 orders pending approval — action required", "warning", "order"),
            (mgr_users[0].id, "lead_stale", "8 leads untouched for 14+ days", "warning", "lead"),
            (mgr_users[2].id, "high_discount", "SO-2025-2015 has 18% discount — needs review", "critical", "order"),
            (director.id, "escalation", "2 approvals escalated to director level", "critical", "order"),
            (mgr_users[0].id, "quota_risk", "Vikram Singh at 42% quota — intervention needed", "warning", None),
            (mgr_users[1].id, "lead_assigned", "10 new leads auto-assigned to your team", "info", "lead"),
            (admin.id, "system", "Monthly analytics report is ready", "info", None),
            (mgr_users[0].id, "duplicate_lead", "3 possible duplicate leads detected", "warning", "lead"),
            (mgr_users[2].id, "credit_exceeded", "Diamond Plaza exceeded credit limit by ₹2.5L", "critical", "order"),
            (director.id, "performance", "Q1 revenue target achieved at 108%", "info", None),
        ]
        for uid, ntype, title, severity, entity in notif_data:
            db.add(Notification(
                tenant_id=tid, user_id=uid, type=ntype, title=title,
                severity=severity, entity_type=entity,
                is_read=random.random() > 0.6,
                created_at=days_ago(random.randint(0, 7)),
            ))
        await db.flush()

        await db.commit()

        print("=" * 60)
        print(f"Seeded tenant: demo-large")
        print(f"  Login: admin@jewels.com / demo123")
        print(f"  Managers: manager1-3@jewels.com / demo123")
        print(f"  Hunters: hunter1-12@jewels.com / demo123")
        print("-" * 60)
        print(f"  {len(territories)} territories  |  {len(stores)} stores  |  {len(customers)} customers")
        print(f"  {len(products)} products ({sum(2 for _ in products)} variants)")
        print(f"  {len(leads)} leads with full stage + assignment + activity history")
        print(f"  {len(orders)} orders with approvals and comments")
        print(f"  {len(approvals)} approvals with comments and escalations")
        print(f"  PerformanceSnapshots for all {len(hunters)} hunters")
        print(f"  Full AuditLog, Comments, Notifications seeded")
        print("=" * 60)


if __name__ == "__main__":
    asyncio.run(seed())
