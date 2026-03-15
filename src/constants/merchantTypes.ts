export const T = {
  bg: "#040608", s1: "#0a0f16", s2: "#101620", s3: "#181f2c",
  bdr: "rgba(255,255,255,0.055)", bdr2: "rgba(255,255,255,0.11)",
  gold: "#D4952A", g2: "#F0B84A", gL: "rgba(212,149,42,0.10)",
  em: "#1EC97A", emL: "rgba(30,201,122,0.10)",
  bl: "#2A8EE8", blL: "rgba(42,142,232,0.10)",
  rd: "#E84444", rdL: "rgba(232,68,68,0.10)",
  pu: "#8E44E8", puL: "rgba(142,68,232,0.10)",
  te: "#1EC9C9", teL: "rgba(30,201,201,0.10)",
  am: "#E88A22", amL: "rgba(232,138,34,0.10)",
  ro: "#E84488", roL: "rgba(232,68,136,0.10)",
  tx: "#EAE5DC", mu: "rgba(234,229,220,0.42)", dm: "rgba(234,229,220,0.18)",
  DF: "'Syne',sans-serif", BF: "'DM Sans',sans-serif",
};

export const MERCHANT_TYPES = [
  {
    id: "restaurant", icon: "🍽️", label: "Restaurant / Café", color: T.am,
    desc: "Food, beverages, traditional or modern",
    kyb: {
      title: "Food Business Verification",
      fields: [
        { key: "bizName", label: "Restaurant / Café Name", type: "text", placeholder: "e.g. Addis Kitchen House" },
        { key: "cuisine", label: "Cuisine Type", type: "select", options: ["Ethiopian Traditional", "Pan-African", "International", "Fast Food", "Café & Pastry", "Juice Bar", "Mixed"] },
        { key: "address", label: "Physical Address", type: "text", placeholder: "Street, sub-city, woreda" },
        { key: "seatingCapacity", label: "Seating Capacity", type: "number", placeholder: "e.g. 50" },
        { key: "tradeLicense", label: "Trade License Number", type: "text", placeholder: "AA-TL-XXXXXXX" },
        { key: "healthPermit", label: "Addis Ababa Food Safety Permit No.", type: "text", placeholder: "AAFSP-XXXXX" },
        { key: "tin", label: "TIN (Tax ID Number)", type: "text", placeholder: "10-digit TIN" },
        { key: "ownerName", label: "Business Owner Full Name", type: "text", placeholder: "Full name as on ID" },
        { key: "bankAccount", label: "Commercial Bank Account", type: "text", placeholder: "CBE / Awash / Abyssinia" },
      ],
      docs: ["✅ Trade License (Ministry of Trade)", "✅ Food Safety Permit (AAHB)", "✅ TIN Certificate (ERCA)", "✅ Owner National ID / Kebele ID", "✅ Commercial Bank Account Proof"],
      aiGuidePrompt: "Give a 2-sentence guide for an Ethiopian restaurant registering on a city super app."
    },
    dashboard: "restaurant"
  },
  {
    id: "salon", icon: "💇", label: "Salon & Beauty Spa", color: T.ro,
    desc: "Hair, skin, nails, wellness",
    kyb: {
      title: "Beauty Business Verification",
      fields: [
        { key: "bizName", label: "Salon / Spa Name", type: "text", placeholder: "e.g. Addis Glow Salon" },
        { key: "specialties", label: "Services Offered", type: "select", options: ["Hair Salon", "Nail Studio", "Full Spa", "Men's Barbershop", "Skincare Clinic", "Combo Beauty Center"] },
        { key: "address", label: "Physical Address", type: "text", placeholder: "Street, sub-city" },
        { key: "staffCount", label: "Number of Stylists / Therapists", type: "number", placeholder: "e.g. 4" },
        { key: "tradeLicense", label: "Trade License Number", type: "text", placeholder: "AA-TL-XXXXXXX" },
        { key: "healthPermit", label: "Hygiene & Safety Permit No.", type: "text", placeholder: "AAHB-XXXXX" },
        { key: "tin", label: "TIN Number", type: "text", placeholder: "10-digit TIN" },
        { key: "ownerName", label: "Owner Full Name", type: "text", placeholder: "" },
        { key: "socialMedia", label: "Instagram / TikTok (optional)", type: "text", placeholder: "@yoursalon" },
      ],
      docs: ["✅ Trade License", "✅ Hygiene Certificate (Addis Health Bureau)", "✅ TIN Certificate", "✅ Owner ID", "✅ Salon Premises Photo"],
      aiGuidePrompt: "Give 2-sentence onboarding tip for an Addis Ababa salon joining a city booking platform."
    },
    dashboard: "salon"
  },
  {
    id: "clinic", icon: "🏥", label: "Medical Clinic / Hospital", color: T.bl,
    desc: "GP, specialist, dental, lab",
    kyb: {
      title: "Healthcare Provider Verification",
      fields: [
        { key: "bizName", label: "Clinic / Hospital Name", type: "text", placeholder: "e.g. Mekdes Medical Center" },
        { key: "facilityType", label: "Facility Type", type: "select", options: ["General Practice", "Specialist Clinic", "Dental", "Pediatrics", "Maternity", "Diagnostic Lab", "Pharmacy", "Full Hospital"] },
        { key: "address", label: "Physical Address", type: "text", placeholder: "Street, sub-city" },
        { key: "doctorCount", label: "Number of Physicians", type: "number", placeholder: "e.g. 5" },
        { key: "mohLicense", label: "Ministry of Health License No.", type: "text", placeholder: "MOH-ETH-XXXXX" },
        { key: "aahbPermit", label: "Addis Ababa Health Bureau Permit", type: "text", placeholder: "AAHB-CLINIC-XXXXX" },
        { key: "tin", label: "TIN Number", type: "text", placeholder: "10-digit TIN" },
        { key: "medDirector", label: "Medical Director Full Name & License", type: "text", placeholder: "Name + License No." },
        { key: "bankAccount", label: "Bank Account", type: "text", placeholder: "Bank name & account" },
      ],
      docs: ["✅ MoH Facility License", "✅ AAHB Operating Permit", "✅ Medical Director License (EMHPC)", "✅ TIN Certificate", "✅ Facility Inspection Report"],
      aiGuidePrompt: "Give 2-sentence guide for an Addis Ababa medical clinic registering for digital appointments."
    },
    dashboard: "clinic"
  },
  {
    id: "garage", icon: "🔧", label: "Auto Garage / Workshop", color: T.pu,
    desc: "Repairs, servicing, tyres",
    kyb: {
      title: "Auto Service Verification",
      fields: [
        { key: "bizName", label: "Garage / Workshop Name", type: "text", placeholder: "e.g. Addis Auto Pro" },
        { key: "serviceType", label: "Service Specialisation", type: "select", options: ["General Repair", "Engine & Gearbox", "Electrical & Electronics", "Body Shop & Paint", "Tyre & Alignment", "EV & Hybrid Service", "Full Service Workshop"] },
        { key: "address", label: "Physical Address", type: "text", placeholder: "Street, sub-city" },
        { key: "bayCount", label: "Number of Service Bays", type: "number", placeholder: "e.g. 6" },
        { key: "tradeLicense", label: "Trade License Number", type: "text", placeholder: "AA-TL-XXXXXXX" },
        { key: "etmca", label: "Ethiopian Transport Authority Certificate", type: "text", placeholder: "ETMA-XXXXX" },
        { key: "tin", label: "TIN Number", type: "text", placeholder: "10-digit TIN" },
        { key: "ownerName", label: "Owner Full Name", type: "text", placeholder: "" },
      ],
      docs: ["✅ Trade License", "✅ Transport Authority Certificate (ETMA)", "✅ TIN Certificate", "✅ Owner ID", "✅ Premises Photo"],
      aiGuidePrompt: "Give 2 sentences for an Addis Ababa auto garage joining a city service booking platform."
    },
    dashboard: "garage"
  },
  {
    id: "delala", icon: "🏢", label: "Property Agency (Delala)", color: T.te,
    desc: "Rental, sales, property management",
    kyb: {
      title: "Property Agency Verification",
      fields: [
        { key: "bizName", label: "Agency / Delala Name", type: "text", placeholder: "e.g. Bole Properties Ltd." },
        { key: "agencyType", label: "Agency Focus", type: "select", options: ["Residential Rental", "Commercial Leasing", "Property Sales", "Property Management", "Land Brokerage", "Mixed Portfolio"] },
        { key: "address", label: "Office Address", type: "text", placeholder: "Street, sub-city" },
        { key: "agentCount", label: "Number of Licensed Agents", type: "number", placeholder: "e.g. 8" },
        { key: "tradeLicense", label: "Trade License Number", type: "text", placeholder: "AA-TL-XXXXXXX" },
        { key: "realEstateLicense", label: "Real Estate Broker License (MoUDHC)", type: "text", placeholder: "MUDHC-XXXXX" },
        { key: "tin", label: "TIN Number", type: "text", placeholder: "10-digit TIN" },
        { key: "ownerName", label: "Agency Director Name", type: "text", placeholder: "" },
        { key: "fidelityBond", label: "Fidelity Bond / Surety (ETB)", type: "number", placeholder: "e.g. 500000" },
      ],
      docs: ["✅ Trade License", "✅ Real Estate Broker License (MoUDHC)", "✅ TIN Certificate", "✅ Fidelity Bond Certificate", "✅ Director ID & ERCA Clearance"],
      aiGuidePrompt: "Give 2-sentence guide for an Addis Ababa property agency listing on a verified digital broker platform."
    },
    dashboard: "delala"
  },
  {
    id: "parking", icon: "🅿️", label: "Parking Lot Operator", color: T.bl,
    desc: "Manage parking spots and fees",
    kyb: {
      title: "Parking Business Verification",
      fields: [
        { key: "bizName", label: "Parking Lot Name", type: "text", placeholder: "e.g. Meskel Square Parking" },
        { key: "location", label: "Physical Location", type: "text", placeholder: "Sub-city, Woreda" },
        { key: "capacity", label: "Total Parking Capacity", type: "number", placeholder: "e.g. 100" },
        { key: "tradeLicense", label: "Trade License Number", type: "text", placeholder: "AA-TL-XXXXXXX" },
        { key: "tin", label: "TIN Number", type: "text", placeholder: "10-digit TIN" },
      ],
      docs: ["✅ Trade License", "✅ Land Use Permit", "✅ TIN Certificate"],
      aiGuidePrompt: "Guide for parking lot operators in Addis Ababa."
    },
    dashboard: "parking"
  },
  {
    id: "employer", icon: "💼", label: "Employer / Recruiter", color: T.pu,
    desc: "Post jobs and hire citizens",
    kyb: {
      title: "Employer Verification",
      fields: [
        { key: "bizName", label: "Company Name", type: "text", placeholder: "e.g. Ethio Tech Solutions" },
        { key: "industry", label: "Industry", type: "select", options: ["Technology", "Manufacturing", "Construction", "Services", "Retail", "Other"] },
        { key: "tradeLicense", label: "Trade License Number", type: "text", placeholder: "AA-TL-XXXXXXX" },
        { key: "tin", label: "TIN Number", type: "text", placeholder: "10-digit TIN" },
      ],
      docs: ["✅ Trade License", "✅ TIN Certificate", "✅ Company Profile"],
      aiGuidePrompt: "Guide for employers hiring in Addis Ababa."
    },
    dashboard: "employer"
  },
  {
    id: "ekub", icon: "🤝", label: "Ekub Organizer", color: T.em,
    desc: "Traditional saving and credit associations",
    kyb: {
      title: "Ekub Organizer Verification",
      fields: [
        { key: "bizName", label: "Ekub Group Name", type: "text", placeholder: "e.g. Unity Ekub" },
        { key: "ekubType", label: "Ekub Type", type: "select", options: ["Daily", "Weekly", "Monthly"] },
        { key: "tin", label: "TIN Number (if registered)", type: "text", placeholder: "10-digit TIN" },
      ],
      docs: ["✅ Organizer ID", "✅ Group Bylaws (optional)"],
      aiGuidePrompt: "Guide for Ekub organizers in Addis Ababa."
    },
    dashboard: "ekub"
  },
  {
    id: "seller", icon: "🛍️", label: "Online Seller / Marketplace", color: T.am,
    desc: "Sell products on the Citylink marketplace",
    kyb: {
      title: "Seller Verification",
      fields: [
        { key: "bizName", label: "Shop Name", type: "text", placeholder: "e.g. Addis Online Store" },
        { key: "category", label: "Product Category", type: "select", options: ["Electronics", "Fashion", "Home", "Groceries", "Other"] },
        { key: "tin", label: "TIN Number", type: "text", placeholder: "10-digit TIN" },
      ],
      docs: ["✅ Trade License (if applicable)", "✅ TIN Certificate", "✅ ID Card"],
      aiGuidePrompt: "Guide for sellers on the Addis Ababa marketplace."
    },
    dashboard: "seller"
  },
  {
    id: "bus", icon: "🚌", label: "Transport Operator (Bus/Taxi)", color: T.bl,
    desc: "Public or private transport services",
    kyb: {
      title: "Transport Business Verification",
      fields: [
        { key: "bizName", label: "Transport Company / Name", type: "text", placeholder: "e.g. Sheger Bus" },
        { key: "vehicleType", label: "Vehicle Type", type: "select", options: ["Bus", "Minibus", "Taxi", "Ride Service"] },
        { key: "licensePlate", label: "Primary License Plate", type: "text", placeholder: "Code 3 - XXXXX" },
        { key: "tradeLicense", label: "Transport License Number", type: "text", placeholder: "AA-TL-XXXXXXX" },
        { key: "tin", label: "TIN Number", type: "text", placeholder: "10-digit TIN" },
      ],
      docs: ["✅ Transport License", "✅ Vehicle Registration", "✅ Insurance"],
      aiGuidePrompt: "Guide for transport operators in Addis Ababa."
    },
    dashboard: "bus"
  },
  {
    id: "vehicle_dealer", icon: "🚘", label: "Vehicle Dealer / Importer", color: T.pu,
    desc: "New, used, import vehicles",
    kyb: {
      title: "Vehicle Dealer Verification",
      fields: [
        { key: "bizName", label: "Dealership Name", type: "text", placeholder: "e.g. Addis Auto Gallery" },
        { key: "dealerType", label: "Dealer Type", type: "select", options: ["New Vehicle Dealer", "Used Vehicle Dealer", "Vehicle Importer", "Electric Vehicle Dealer", "Commercial Vehicles", "Two & Three Wheelers"] },
        { key: "address", label: "Showroom Address", type: "text", placeholder: "Street, sub-city" },
        { key: "showroomSize", label: "Showroom Size (sqm)", type: "number", placeholder: "e.g. 500" },
        { key: "tradeLicense", label: "Trade License Number", type: "text", placeholder: "AA-TL-XXXXXXX" },
        { key: "etmaCert", label: "Ethiopian Transport Authority Dealer Cert.", type: "text", placeholder: "ETMA-DEALER-XXXXX" },
        { key: "importLicense", label: "Import / Export License (if applicable)", type: "text", placeholder: "MOT-IMP-XXXXX" },
        { key: "tin", label: "TIN Number", type: "text", placeholder: "10-digit TIN" },
        { key: "ownerName", label: "Owner / Director Name", type: "text", placeholder: "" },
      ],
      docs: ["✅ Trade License", "✅ ETMA Dealer Certificate", "✅ Import License (for importers)", "✅ TIN Certificate", "✅ Showroom Photos & Ownership Proof"],
      aiGuidePrompt: "Give 2-sentence onboarding tip for an Addis Ababa vehicle dealership joining a digital marketplace."
    },
    dashboard: "vehicle_dealer"
  },
  {
    id: "hotel", icon: "🏨", label: "Hotel / Guesthouse", color: T.gold,
    desc: "Accommodation & lodging",
    kyb: {
      title: "Hospitality Verification",
      fields: [
        { key: "bizName", label: "Hotel / Guesthouse Name", type: "text", placeholder: "e.g. Ghion International Hotel" },
        { key: "propertyType", label: "Property Type", type: "select", options: ["5-Star Hotel", "4-Star Hotel", "3-Star Hotel", "Boutique Hotel", "Guesthouse", "Airbnb / Apartment", "Youth Hostel"] },
        { key: "address", label: "Property Address", type: "text", placeholder: "Street, sub-city" },
        { key: "roomCount", label: "Number of Rooms", type: "number", placeholder: "e.g. 80" },
        { key: "tradeLicense", label: "Trade License Number", type: "text", placeholder: "AA-TL-XXXXXXX" },
        { key: "tourismPermit", label: "Tourism Commission License No.", type: "text", placeholder: "ETC-HOTEL-XXXXX" },
        { key: "firePermit", label: "Fire Safety Certificate No.", type: "text", placeholder: "AAFSC-XXXXX" },
        { key: "tin", label: "TIN Number", type: "text", placeholder: "10-digit TIN" },
        { key: "ownerName", label: "Owner / GM Full Name", type: "text", placeholder: "" },
        { key: "bankAccount", label: "Commercial Bank Account", type: "text", placeholder: "" },
      ],
      docs: ["✅ Trade License", "✅ Ethiopian Tourism Commission License", "✅ Fire Safety Certificate (AAFD)", "✅ TIN Certificate", "✅ Property Photos (min 10)"],
      aiGuidePrompt: "Give 2-sentence tip for an Addis Ababa hotel listing rooms on a city super app."
    },
    dashboard: "hotel"
  },
  {
    id: "supermarket", icon: "🛒", label: "Supermarket / Retail Shop", color: T.em,
    desc: "Grocery, FMCG, retail goods",
    kyb: {
      title: "Retail Business Verification",
      fields: [
        { key: "bizName", label: "Store Name", type: "text", placeholder: "e.g. Bole Fresh Market" },
        { key: "storeType", label: "Store Type", type: "select", options: ["Full Supermarket", "Grocery / Mini Market", "Convenience Store", "Wholesale / Bulk", "Pharmacy", "Electronics Shop", "Clothing & Fashion", "Hardware Store"] },
        { key: "address", label: "Store Address", type: "text", placeholder: "Street, sub-city" },
        { key: "floorArea", label: "Store Floor Area (sqm)", type: "number", placeholder: "e.g. 200" },
        { key: "tradeLicense", label: "Trade License Number", type: "text", placeholder: "AA-TL-XXXXXXX" },
        { key: "tin", label: "TIN Number", type: "text", placeholder: "10-digit TIN" },
        { key: "ownerName", label: "Owner Full Name", type: "text", placeholder: "" },
        { key: "bankAccount", label: "Bank Account", type: "text", placeholder: "" },
      ],
      docs: ["✅ Trade License", "✅ TIN Certificate", "✅ Owner ID", "✅ Store Exterior Photo", "✅ Bank Account Proof"],
      aiGuidePrompt: "Give 2-sentence guide for an Addis Ababa supermarket joining an e-commerce delivery platform."
    },
    dashboard: "supermarket"
  },
  {
    id: "event_venue", icon: "🎪", label: "Event Venue / Hall", color: T.pu,
    desc: "Weddings, conferences, concerts",
    kyb: {
      title: "Event Venue Verification",
      fields: [
        { key: "bizName", label: "Venue Name", type: "text", placeholder: "e.g. Skylight Convention Centre" },
        { key: "venueType", label: "Venue Type", type: "select", options: ["Wedding Hall", "Conference Centre", "Concert / Live Music Venue", "Sports & Rec Hall", "Open Air / Garden", "Co-working / Meeting Rooms", "Multi-purpose Hall"] },
        { key: "address", label: "Venue Address", type: "text", placeholder: "Street, sub-city" },
        { key: "maxCapacity", label: "Maximum Guest Capacity", type: "number", placeholder: "e.g. 500" },
        { key: "tradeLicense", label: "Trade License Number", type: "text", placeholder: "AA-TL-XXXXXXX" },
        { key: "firePermit", label: "Fire Safety Certificate", type: "text", placeholder: "AAFSC-XXXXX" },
        { key: "buildingPermit", label: "Addis Building Permit / Occupancy Cert.", type: "text", placeholder: "AACRA-XXXXX" },
        { key: "tin", label: "TIN Number", type: "text", placeholder: "10-digit TIN" },
        { key: "ownerName", label: "Owner / Manager Name", type: "text", placeholder: "" },
      ],
      docs: ["✅ Trade License", "✅ Fire Safety Certificate", "✅ Building Occupancy Permit (AACRA)", "✅ TIN Certificate", "✅ Venue Photos (interior & exterior)"],
      aiGuidePrompt: "Give 2-sentence guide for an Addis Ababa event venue listing on a booking platform."
    },
    dashboard: "event_venue"
  },
  {
    id: "logistics", icon: "🚚", label: "Logistics / Courier", color: T.am,
    desc: "Delivery, freight, last-mile",
    kyb: {
      title: "Logistics Business Verification",
      fields: [
        { key: "bizName", label: "Company Name", type: "text", placeholder: "e.g. Addis Swift Logistics" },
        { key: "serviceType", label: "Service Type", type: "select", options: ["Same-Day Courier", "Next-Day Delivery", "Intercity Freight", "Cold Chain / Food Delivery", "Motorcycle / Bajaj Dispatch", "Moving & Relocation", "International Freight Forwarder"] },
        { key: "address", label: "Operations Address / Depot", type: "text", placeholder: "Street, sub-city" },
        { key: "fleetSize", label: "Fleet Size (vehicles)", type: "number", placeholder: "e.g. 20" },
        { key: "tradeLicense", label: "Trade License Number", type: "text", placeholder: "AA-TL-XXXXXXX" },
        { key: "etmaCert", label: "ETMA Transport Operating Licence", type: "text", placeholder: "ETMA-TOL-XXXXX" },
        { key: "tin", label: "TIN Number", type: "text", placeholder: "10-digit TIN" },
        { key: "ownerName", label: "Owner / Director Name", type: "text", placeholder: "" },
        { key: "insurance", label: "Fleet Insurance Policy No.", type: "text", placeholder: "EIC-XXXXX" },
      ],
      docs: ["✅ Trade License", "✅ ETMA Transport Operating Licence", "✅ Fleet Insurance Certificate", "✅ TIN Certificate", "✅ Driver List with Licenses"],
      aiGuidePrompt: "Give 2-sentence guide for an Addis Ababa courier company integrating with a city logistics platform."
    },
    dashboard: "logistics"
  },
  {
    id: "education", icon: "🎓", label: "School / Training Centre", color: T.bl,
    desc: "Private schools, tutoring, vocational",
    kyb: {
      title: "Education Provider Verification",
      fields: [
        { key: "bizName", label: "Institution Name", type: "text", placeholder: "e.g. Mekdes Academy" },
        { key: "eduType", label: "Education Type", type: "select", options: ["Private Primary School", "Private Secondary School", "Higher Education / College", "Tutoring Centre", "Vocational / TVET", "Language School", "Coding Bootcamp", "Religious Education"] },
        { key: "address", label: "Campus Address", type: "text", placeholder: "Street, sub-city" },
        { key: "studentCount", label: "Enrolled Students", type: "number", placeholder: "e.g. 300" },
        { key: "moeLicense", label: "Ministry of Education License No.", type: "text", placeholder: "MOE-ETH-XXXXX" },
        { key: "aabeLicense", label: "Addis Ababa Education Bureau Permit", type: "text", placeholder: "AABE-XXXXX" },
        { key: "tin", label: "TIN Number", type: "text", placeholder: "10-digit TIN" },
        { key: "directorName", label: "School Director / Principal Name", type: "text", placeholder: "" },
        { key: "bankAccount", label: "Bank Account for Fee Collection", type: "text", placeholder: "" },
      ],
      docs: ["✅ MoE Institution License", "✅ AABE Operating Permit", "✅ TIN Certificate", "✅ Director ID", "✅ Curriculum Approval Letter"],
      aiGuidePrompt: "Give 2-sentence guide for an Addis Ababa school registering on a digital city services platform."
    },
    dashboard: "education"
  },
  {
    id: "gym_fitness", icon: "🏋️", label: "Gym / Sports Centre", color: T.em,
    desc: "Fitness, gym, sports facilities",
    kyb: {
      title: "Fitness Business Verification",
      fields: [
        { key: "bizName", label: "Gym / Centre Name", type: "text", placeholder: "e.g. Addis Iron Gym" },
        { key: "facilityType", label: "Facility Type", type: "select", options: ["Full Gym / Weights", "CrossFit Box", "Yoga & Pilates", "Swimming Pool", "Football Field / Pitch", "Basketball Court", "Boxing / Martial Arts", "Multi-sport Complex"] },
        { key: "address", label: "Facility Address", type: "text", placeholder: "Street, sub-city" },
        { key: "tradeLicense", label: "Trade License Number", type: "text", placeholder: "AA-TL-XXXXXXX" },
        { key: "tin", label: "TIN Number", type: "text", placeholder: "10-digit TIN" },
        { key: "ownerName", label: "Owner Full Name", type: "text", placeholder: "" },
      ],
      docs: ["✅ Trade License", "✅ TIN Certificate", "✅ Owner ID", "✅ Facility Photos"],
      aiGuidePrompt: "Give 2-sentence guide for an Addis Ababa gym registering on a digital city services platform."
    },
    dashboard: "gym_fitness"
  }
];
