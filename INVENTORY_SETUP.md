# Inventory Setup Guide — Admin Catalog Management

## Quick Start: Setting Up India Inventory

After fresh deployment, follow this sequence to set up the India travel catalog.

---

## Step 1: Add Destinations

Go to `/admin/destinations` → Add City

India's top tourism destinations to add first:

### Priority Tier 1 (Golden Triangle + Top Beach)
- Delhi, India
- Agra, India
- Jaipur, India
- Mumbai, India
- Goa, India

### Priority Tier 2 (Major Domestic)
- Manali, India
- Shimla, India
- Leh, India
- Srinagar, India
- Varanasi, India
- Amritsar, India
- Kochi, India
- Munnar, India
- Rishikesh, India
- Jodhpur, India
- Udaipur, India
- Jaisalmer, India
- Hyderabad, India
- Kolkata, India
- Port Blair, India
- Mysore, India
- Coorg, India
- Ranthambore, India
- Aurangabad, India (for Ajanta/Ellora)

### International (if DMC operates outbound)
- Dubai, UAE
- Bangkok, Thailand
- Bali, Indonesia
- Singapore, Singapore
- Phuket, Thailand
- Colombo, Sri Lanka

---

## Step 2: Seed Sightseeing Catalog

Go to `/admin/sightseeing` → Click "Seed India Data"

1. Select "All Cities" or filter by specific city
2. Click "Select All" to select all catalog items
3. Click "Seed X Activities"
4. System will match by city name — destinations must exist first
5. All entries seeded with **Cost = 0** (catalog mode)
6. Update pricing after seeding: Edit each activity → set costAdult/costChild

**Available catalog:** 60+ curated activities for 20+ India cities including:
- Heritage sites (Taj Mahal, Red Fort, Qutub Minar, Amber Fort...)
- Adventure (River Rafting, Pangong Lake, Rohtang Pass...)
- Cultural (Ganga Aarti, Golden Temple, Wagah Border...)
- Nature (Eravikulam NP, Dudhsagar Falls, Kerala Backwaters...)

---

## Step 3: Seed Transfers Catalog

Go to `/admin/transfers` → Click "Seed India Data"

1. Select "All Cities" or filter by city
2. Select all or specific transfers
3. Click "Seed X Transfers"

**Available catalog:** 25+ transfers including:
- Airport Arrivals (Delhi, Mumbai, Goa, Jaipur, Kochi, etc.)
- Airport Departures (all major cities)
- City-to-city routes (Kochi→Munnar, Delhi→Shimla, etc.)
- Local sightseeing cars (full-day hire)
- Shared buses (Delhi→Manali Volvo)

**After seeding:** Update pricing for each transfer (currently set to 0).

---

## Step 4: Add Hotels

Go to `/admin/hotels` → Add Hotel

For each destination, add hotels across categories:
- Budget (₹1,500-3,000/night)
- Standard (₹3,000-6,000/night)
- Deluxe (₹6,000-12,000/night)
- Luxury (₹12,000+/night)

Required fields per hotel:
- Hotel name, category, destination
- Room rate (per night, per room)
- Check-in/check-out times
- Meal plan options (NLAD/BB/HB/FB)
- Images (at least 1)

---

## Step 5: Configure Vehicles

Go to `/admin/vehicles` → the system has default VEHICLE_DATA in `tourWizardUtils.ts`:

| Vehicle | Capacity | Rate Type |
|---------|---------|----------|
| Sedan | 1-3 pax | Per km |
| Innova/SUV | 1-6 pax | Per km |
| Tempo Traveller | 7-12 pax | Per km |
| Luxury Sedan | 1-3 pax | Per km |
| Bus | 13-35 pax | Per km |

---

## Step 6: Set Pricing Rules

Go to `/admin/pricing-rules`:
- Company markup % (default: 20%)
- Agent markup % (default: 10%)
- Service charge % (default: 5%)
- GST rate (5% for tour packages)
- Guide fee per day
- Sightseeing cost per person default

---

## Step 7: Create System Templates

Go to `/admin/system-templates` → Create template for popular routes:
- Delhi-Agra-Jaipur (Golden Triangle) 6N/7D
- Goa Beach Holiday 4N/5D
- Kerala Backwaters & Hills 7N/8D
- Himachal Pradesh (Shimla-Manali) 6N/7D
- Rajasthan Royal Tour 10N/11D

Templates help agents quickly generate quotes without manual setup.

---

## Step 8: Quick Quote Templates

Go to `/admin/quick-quote-templates` → Set defaults for each destination:
- Default hotel category
- Default vehicle type
- Standard inclusions list
- Package inclusions text

---

## Pricing Best Practices

### Setting Activity Prices (Costings)

```
costAdult = Your actual cost from vendor/operator
```

The pricing engine then applies:
- Guide fees
- Markup %
- Service charge %
= Agent-facing price

Agents see the final price, NOT your cost.

### Setting Transfer Prices

```
costPrice = Your cost from transport vendor
costBasis = "Per Vehicle" (recommended for standard transfers)
nightSurcharge = Extra charge for late night/early morning pickups
```

### Image Guidelines

- Resolution: minimum 800×600px
- Format: JPEG/WebP preferred
- Use Unsplash for placeholder images:
  - Taj Mahal: `https://images.unsplash.com/photo-1548013146-72479768bada?w=800`
  - Jaipur Fort: `https://images.unsplash.com/photo-1599661046289-e31897846e41?w=800`
  - Kerala Backwaters: `https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?w=800`
- Replace with licensed images before production use

---

## Bulk Operations

### Import/Export

All inventory pages support CSV import/export:

**Sightseeing Export Headers:**
`id, activityName, destinationId, activityType, costAdult, costChild, currency, isActive`

**Transfers Export Headers:**
`id, transferName, destinationId, transferType, vehicleType, maxPassengers, luggageCapacity, costPrice, currency, costBasis, nightSurcharge, meetingPoint, imageUrl, season, validFrom, validTo, isActive`

**Import Tips:**
1. Export first to get the correct format
2. Update pricing in Excel/Google Sheets
3. Re-import (use `id` field to update existing records)
4. Leave `id` empty for new records

---

*Last updated: March 2026*
