"""Seed script for demo data. Run: python -m app.db.seed"""
import asyncio
import uuid
from datetime import date, datetime, timedelta, timezone
from app.db.engine import AsyncSessionLocal, engine
from app.db.base import Base
from app.db.models import *
from app.core.security import hash_password


async def seed():
    # Create tables
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    async with AsyncSessionLocal() as db:
        # Check if already seeded
        from sqlalchemy import select
        existing = await db.execute(select(Tenant).where(Tenant.slug == "demo"))
        if existing.scalar_one_or_none():
            print("Demo tenant already exists. Skipping seed.")
            return

        pw = hash_password("demo123")
        now = datetime.now(timezone.utc)

        # ---- TENANT ----
        tenant = Tenant(id=uuid.uuid4(), name="StackLogix Demo - Jewels India", slug="demo", settings={
            "currency": "INR", "timezone": "Asia/Kolkata",
            "sla_assignment_hours": 4, "sla_response_hours": 8,
            "business_hours": {"start": 9, "end": 18, "days": [0,1,2,3,4,5]},
        })
        db.add(tenant)
        await db.flush()
        tid = tenant.id

        # ---- USERS ----
        admin = User(tenant_id=tid, email="admin@stacklogix.com", password_hash=pw, full_name="Rajesh Kumar", role="admin")
        director = User(tenant_id=tid, email="director@stacklogix.com", password_hash=pw, full_name="Priya Sharma", role="sales_director")
        mgr1_user = User(tenant_id=tid, email="manager1@stacklogix.com", password_hash=pw, full_name="Amit Patel", role="sales_manager")
        mgr2_user = User(tenant_id=tid, email="manager2@stacklogix.com", password_hash=pw, full_name="Neha Gupta", role="sales_manager")
        hunter_users = [
            User(tenant_id=tid, email=f"hunter{i}@stacklogix.com", password_hash=pw, full_name=name, role="sales_hunter")
            for i, name in enumerate([
                "Vikram Singh", "Ananya Reddy", "Rohit Joshi", "Meera Iyer", "Karan Malhotra"
            ], 1)
        ]
        for u in [admin, director, mgr1_user, mgr2_user] + hunter_users:
            db.add(u)
        await db.flush()

        # ---- MANAGERS ----
        mgr1 = SalesManager(tenant_id=tid, user_id=mgr1_user.id, region="North & West", business_unit="Retail", approval_limit=1000000, discount_approval_limit=15)
        mgr2 = SalesManager(tenant_id=tid, user_id=mgr2_user.id, region="South", business_unit="Wholesale", approval_limit=2000000, discount_approval_limit=20)
        db.add(mgr1); db.add(mgr2)
        await db.flush()

        # ---- HUNTERS ----
        hunters = []
        specs = [["rings","necklaces"], ["earrings","bangles"], ["necklaces","pendants"], ["rings","bangles"], ["earrings","pendants"]]
        for i, u in enumerate(hunter_users):
            h = Hunter(tenant_id=tid, user_id=u.id, manager_id=mgr1.id if i < 3 else mgr2.id,
                       employee_code=f"SH{100+i}", specializations=specs[i], max_active_leads=50)
            db.add(h)
            hunters.append(h)
        await db.flush()

        # ---- TERRITORIES ----
        territories = []
        for name, code, region in [("North India", "NORTH", "Delhi NCR"), ("South India", "SOUTH", "Karnataka"), ("West India", "WEST", "Maharashtra")]:
            t = Territory(tenant_id=tid, name=name, code=code, region=region)
            db.add(t)
            territories.append(t)
        await db.flush()

        # Territory assignments
        for i, h in enumerate(hunters[:3]):
            db.add(TerritoryAssignment(tenant_id=tid, territory_id=territories[i % 3].id, hunter_id=h.id, ownership_type="exclusive", effective_from=date(2024, 1, 1), assigned_by=mgr1_user.id))
        for i, h in enumerate(hunters[3:]):
            db.add(TerritoryAssignment(tenant_id=tid, territory_id=territories[i + 1].id, hunter_id=h.id, ownership_type="shared", effective_from=date(2024, 1, 1), assigned_by=mgr2_user.id))
        await db.flush()

        # ---- STORES ----
        stores = []
        store_data = [
            ("Jewels India - Connaught Place", "CP01", "retail", "New Delhi", territories[0].id),
            ("Jewels India - Indiranagar", "BLR01", "retail", "Bangalore", territories[1].id),
            ("Jewels India - Bandra", "MUM01", "retail", "Mumbai", territories[2].id),
            ("Jewels India Online", "ONL01", "online", "Pan India", territories[0].id),
            ("Jewels India - Koramangala", "BLR02", "retail", "Bangalore", territories[1].id),
        ]
        for name, code, channel, city, ter_id in store_data:
            s = Store(tenant_id=tid, territory_id=ter_id, name=name, code=code, channel=channel, city=city)
            db.add(s)
            stores.append(s)
        await db.flush()

        # ---- CUSTOMERS ----
        customers = []
        cust_data = [
            ("Shree Jewellers", "retailer", "Delhi", "27AABCS1234A1Z5", 500000, 30),
            ("Kundan Palace", "wholesaler", "Jaipur", "08AABCK5678B1Z3", 2000000, 45),
            ("Annapurna Gold House", "retailer", "Bangalore", "29AABCA9012C1Z1", 300000, 30),
            ("Lakshmi Diamonds", "distributor", "Mumbai", "27AABCL3456D1Z9", 5000000, 60),
            ("Rani Jewels", "retailer", "Chennai", "33AABCR7890E1Z7", 200000, 15),
            ("Meenakshi Arts", "wholesaler", "Hyderabad", "36AABCM2345F1Z5", 1500000, 45),
            ("Sagar Gold", "retailer", "Pune", "27AABCS6789G1Z3", 400000, 30),
            ("Diamond Plaza", "distributor", "Surat", "24AABCD0123H1Z1", 3000000, 60),
            ("Royal Ornaments", "retailer", "Lucknow", "09AABCR4567I1Z9", 600000, 30),
            ("Heritage Jewels", "wholesaler", "Ahmedabad", "24AABCH8901J1Z7", 1000000, 45),
        ]
        for i, (name, ctype, city, gst, credit, days) in enumerate(cust_data):
            c = Customer(tenant_id=tid, customer_code=f"CUST{1001+i}", customer_name=name, customer_type=ctype,
                         city=city, gst_number=gst, credit_limit=credit, credit_days=days, status="active",
                         contact_person=f"Mr. {name.split()[0]}", phone=f"+91 98{i}00{i}1234", email=f"info@{name.lower().replace(' ', '')}.com",
                         assigned_hunter_id=hunters[i % 5].id, territory_id=territories[i % 3].id)
            db.add(c)
            customers.append(c)
        await db.flush()

        # ---- PRODUCT CATEGORIES ----
        categories = []
        for cname in ["Rings", "Necklaces", "Earrings", "Bangles", "Pendants"]:
            cat = ProductCategory(tenant_id=tid, name=cname)
            db.add(cat)
            categories.append(cat)
        await db.flush()

        # ---- PRODUCTS ----
        products = []
        prod_data = [
            ("Radiance Solitaire Ring", "RSR-001", categories[0].id, "engagement", "female", 85000),
            ("Eternal Band", "EB-002", categories[0].id, "wedding", "unisex", 45000),
            ("Royal Heritage Necklace", "RHN-003", categories[1].id, "bridal", "female", 250000),
            ("Kundan Choker", "KC-004", categories[1].id, "festive", "female", 180000),
            ("Diamond Drop Earrings", "DDE-005", categories[2].id, "daily", "female", 35000),
            ("Chandelier Earrings", "CE-006", categories[2].id, "party", "female", 65000),
            ("Classic Gold Bangle Set", "CGB-007", categories[3].id, "daily", "female", 120000),
            ("Diamond Studded Bangle", "DSB-008", categories[3].id, "festive", "female", 200000),
            ("Heart Pendant", "HP-009", categories[4].id, "gift", "female", 28000),
            ("Star Diamond Pendant", "SDP-010", categories[4].id, "daily", "female", 42000),
            ("Men's Diamond Ring", "MDR-011", categories[0].id, "daily", "male", 55000),
            ("Polki Necklace Set", "PNS-012", categories[1].id, "bridal", "female", 350000),
            ("Temple Earrings", "TE-013", categories[2].id, "traditional", "female", 48000),
            ("Antique Bangle", "AB-014", categories[3].id, "traditional", "female", 95000),
            ("Mangalsutra Pendant", "MSP-015", categories[4].id, "wedding", "female", 75000),
        ]
        for pname, code, cat_id, occasion, gender, price in prod_data:
            p = Product(tenant_id=tid, design_code=code, product_name=pname, category_id=cat_id,
                        occasion=occasion, gender=gender, status="active", is_sellable=True, created_by=admin.id)
            db.add(p)
            products.append(p)
        await db.flush()

        # Product variants
        for p, (_, code, _, _, _, price) in zip(products, prod_data):
            for karat in ["18K", "22K"]:
                weight = round(price / 6000 * 0.7, 2)
                v = ProductVariant(
                    tenant_id=tid, product_id=p.id, variant_sku=f"{code}-{karat}",
                    karat=karat, metal_type="gold", gross_weight_gm=weight,
                    metal_weight_gm=round(weight * 0.85, 2), finding_weight_gm=round(weight * 0.15, 2),
                    gold_rate_per_gm=6200 if karat == "22K" else 5200,
                    gold_amount=round(weight * 0.85 * (6200 if karat == "22K" else 5200), 2),
                    diamond_quality="VS-GH", total_carats=round(price / 80000, 2),
                    diamond_amount=round(price * 0.3, 2), making_charges=round(price * 0.12, 2),
                    base_price=price, selling_price=round(price * 1.15, 2),
                )
                db.add(v)
        await db.flush()

        # ---- LEADS ----
        stages = ["new", "new", "contacted", "contacted", "qualified", "qualified", "proposal",
                  "proposal", "negotiation", "negotiation", "won", "won", "won", "lost", "lost",
                  "new", "contacted", "qualified", "proposal", "negotiation",
                  "new", "new", "contacted", "qualified", "proposal",
                  "negotiation", "won", "lost", "new", "contacted"]
        sources = ["website", "referral", "walk_in", "import", "manual"]
        priorities = ["low", "medium", "medium", "high", "urgent"]

        for i in range(30):
            created = now - timedelta(days=30 - i, hours=i % 8)
            stage = stages[i]
            hunter = hunters[i % 5] if stage != "new" or i > 20 else None
            lead = Lead(
                tenant_id=tid, source=sources[i % 5], contact_name=f"Lead Contact {i+1}",
                company_name=f"Company {chr(65 + i % 26)} Jewellers",
                contact_email=f"lead{i+1}@example.com", contact_phone=f"+91 99{i:02d}001234",
                location_city=["Delhi", "Mumbai", "Bangalore", "Chennai", "Hyderabad"][i % 5],
                stage=stage, priority=priorities[i % 5],
                estimated_value=round(50000 + (i * 25000) + (i % 7 * 10000), 2),
                product_interest=[categories[i % 5].name],
                assigned_hunter_id=hunter.id if hunter else None,
                assigned_at=created + timedelta(hours=2) if hunter else None,
                assigned_by=mgr1_user.id if hunter else None,
                territory_id=territories[i % 3].id,
                store_id=stores[i % 5].id,
                assignment_sla_deadline=created + timedelta(hours=4),
                first_response_sla_deadline=(created + timedelta(hours=10)) if hunter else None,
                created_at=created, created_by=admin.id,
                won_at=(created + timedelta(days=5)) if stage == "won" else None,
                lost_at=(created + timedelta(days=3)) if stage == "lost" else None,
                lost_reason="Price too high" if stage == "lost" else None,
            )
            db.add(lead)
        await db.flush()

        # ---- ORDERS ----
        statuses = ["draft", "submitted", "pending_approval", "pending_approval", "approved",
                     "approved", "approved", "rejected", "rework", "confirmed"]
        for i in range(10):
            o = Order(
                tenant_id=tid, order_number=f"SO-2024-{1001+i}",
                order_date=date(2024, 6, 1 + i), customer_id=customers[i].id,
                hunter_id=hunters[i % 5].id, store_id=stores[i % 5].id,
                territory_id=territories[i % 3].id, order_type="standard",
                status=statuses[i], total_amount=round(100000 + i * 50000, 2),
                total_discount=round(i * 2000, 2), currency="INR",
                submitted_at=now - timedelta(days=10 - i) if statuses[i] != "draft" else None,
                approved_at=now - timedelta(days=5 - i) if statuses[i] == "approved" else None,
                created_by=hunter_users[i % 5].id,
            )
            db.add(o)
            await db.flush()

            # Order line
            ol = OrderLine(tenant_id=tid, order_id=o.id, product_id=products[i].id,
                           variant_sku=f"{prod_data[i][1]}-22K", quantity=1 + i % 3, item_status="active")
            db.add(ol)
            await db.flush()

            # Gold detail
            db.add(OrderLineGold(tenant_id=tid, order_line_id=ol.id, gold_kt="22K",
                                 gold_rate_per_gm=6200, metal_weight_per_unit=8.5 + i,
                                 gross_weight_per_unit=10 + i, gold_amount_per_unit=round((8.5 + i) * 6200, 2)))

            # Pricing
            base = prod_data[i][5]
            db.add(OrderLinePricing(tenant_id=tid, order_line_id=ol.id,
                                    gold_amount_per_unit=round(base * 0.5, 2),
                                    making_charges_per_unit=round(base * 0.12, 2),
                                    diamond_amount_per_unit=round(base * 0.3, 2),
                                    base_price_per_unit=base, margin_pct=15,
                                    selling_price_per_unit=round(base * 1.15, 2),
                                    line_total=round(base * 1.15 * (1 + i % 3), 2)))

            # Approval for pending orders
            if statuses[i] in ["pending_approval"]:
                db.add(Approval(
                    tenant_id=tid, entity_type="order", entity_id=o.id,
                    requested_by=hunter_users[i % 5].id,
                    assigned_to=mgr1_user.id if i < 5 else mgr2_user.id,
                    status="pending",
                    submitted_data={"order_number": o.order_number, "total": float(o.total_amount or 0)},
                ))
        await db.flush()

        # ---- APPROVAL RULES ----
        db.add(ApprovalRule(tenant_id=tid, name="High Value Order Approval", rule_type="order_value",
                            condition={"field": "total_amount", "operator": "gt", "value": 500000},
                            required_role="sales_manager", priority=10))
        db.add(ApprovalRule(tenant_id=tid, name="Discount Approval", rule_type="discount_pct",
                            condition={"field": "discount_pct", "operator": "gt", "value": 10},
                            required_role="sales_manager", priority=20))
        await db.flush()

        # ---- DISCOUNT RULES ----
        db.add(DiscountRule(tenant_id=tid, name="Volume Discount 5+", rule_type="volume",
                            conditions={"min_quantity": 5}, discount_type="percentage", discount_value=5,
                            max_discount_pct=10, effective_from=date(2024, 1, 1), created_by=mgr1_user.id))
        db.add(DiscountRule(tenant_id=tid, name="Wholesaler Tier Discount", rule_type="customer_tier",
                            scope_type="customer_type", conditions={"customer_type": "wholesaler"},
                            discount_type="percentage", discount_value=8, max_discount_pct=12,
                            requires_approval_above_pct=10, effective_from=date(2024, 1, 1), created_by=mgr1_user.id))
        db.add(DiscountRule(tenant_id=tid, name="Seasonal Diwali Discount", rule_type="seasonal",
                            conditions={"season": "diwali"}, discount_type="percentage", discount_value=10,
                            max_discount_pct=15, effective_from=date(2024, 10, 1), effective_to=date(2024, 11, 15),
                            created_by=mgr2_user.id))
        await db.flush()

        # ---- NOTIFICATIONS ----
        for i, h in enumerate(hunter_users[:3]):
            db.add(Notification(tenant_id=tid, user_id=mgr1_user.id, type="lead_assigned",
                                title=f"New lead assigned to {h.full_name}", severity="info",
                                entity_type="lead", created_at=now - timedelta(hours=i+1)))
        db.add(Notification(tenant_id=tid, user_id=mgr1_user.id, type="approval_needed",
                            title="Order SO-2024-1003 requires approval", severity="warning", entity_type="order"))
        db.add(Notification(tenant_id=tid, user_id=mgr1_user.id, type="sla_breach",
                            title="3 leads have breached assignment SLA", severity="critical"))
        await db.flush()

        await db.commit()
        print(f"Seeded demo tenant '{tenant.slug}' with ID {tenant.id}")
        print(f"  Admin: admin@stacklogix.com / demo123")
        print(f"  Manager 1: manager1@stacklogix.com / demo123")
        print(f"  Manager 2: manager2@stacklogix.com / demo123")
        print(f"  Hunters: hunter1-5@stacklogix.com / demo123")
        print(f"  {len(products)} products, {30} leads, {10} orders")


if __name__ == "__main__":
    asyncio.run(seed())
