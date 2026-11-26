export interface VehicleColor {
  name: string;
  hex: string;
  borderHex?: string;
  cssFilter?: string;
}

export interface VehicleSpec {
  engine: string;
  horsepower: string;
  torque: string;
  acceleration: string; // 0-100 km/h
  topSpeed: string;
  transmission: string;
  fuelType: string;
  driveTrain: string;
  consumption?: string;
  curbWeight?: string;
}

export interface Vehicle {
  id: string;
  type: "car" | "bike";
  name: string;
  modelCode: string;
  tagline: string;
  price: number; // USD Price
  emiMonthly: number; // Monthly EMI in USD
  image: string;
  featured: boolean;
  colors: VehicleColor[];
  specs: VehicleSpec;
  description: string;
  highlightFeatures: string[];
  receptionistRecommendation?: string;
  stock: number;
}

export const VEHICLES: Vehicle[] = [
  // ======================== CARS (10 MODELS) ========================
  {
    id: "rolls-royce-ghost",
    type: "car",
    name: "Rolls-Royce Ghost Black Badge",
    modelCode: "RR-GHOST-BB-V12",
    tagline: "The Apex of Beverly Hills Nocturnal Opulence",
    price: 462400,
    emiMonthly: 7700,
    image: "/images/cars/rolls-royce.jpg",
    featured: true,
    colors: [
      { name: "Diamond Black / Bespoke Mandarin", hex: "#080809" },
      { name: "Arctic White Coachline", hex: "#F5F5F7" },
      { name: "Imperial Sovereign Gold", hex: "#D4AF37" },
    ],
    specs: {
      engine: "6.75L Twin-Turbocharged V12",
      horsepower: "563 HP @ 5,000 RPM",
      torque: "850 Nm @ 1,600 RPM",
      acceleration: "4.6 sec (0-100 km/h)",
      topSpeed: "250 km/h",
      transmission: "8-Speed Satellite Aided ZF Automatic",
      fuelType: "Premium 98 Octane",
      driveTrain: "All-Wheel Drive with All-Wheel Steering",
      consumption: "6.4 km/L",
      curbWeight: "2,490 kg",
    },
    description:
      "Commissioned exclusively for VEYLORA Beverly Hills at $462,400 USD. Features the signature Illuminated Fascia, Shooting Star Bespoke Starlight Headliner, Planar Suspension System, and carbon-alloy composite wheels.",
    highlightFeatures: [
      "Bespoke Shooting Star Headliner with 1,344 Fiber Optic Lights",
      "Planar Suspension with Flagbearer Stereo Camera Road Scanner",
      "Bespoke 18-Speaker 1,300W Studio Audio Architecture",
      "Hand-Polished Black Chrome Pantheon Grille & Spirit of Ecstasy",
    ],
    receptionistRecommendation: "Recommended by Sophia Laurent as our flagship Beverly Hills commission.",
    stock: 2,
  },
  {
    id: "maybach-s680",
    type: "car",
    name: "Mercedes-Maybach S 680",
    modelCode: "Z223-V12-4MATIC",
    tagline: "The Zenith of Chauffeur-Driven Opulence",
    price: 240000,
    emiMonthly: 4100,
    image: "/images/cars/maybach.jpg",
    featured: true,
    colors: [
      { name: "Two-Tone Kalahari Gold & Obsidian Black", hex: "#D4AF37" },
      { name: "Diamond White Bright", hex: "#F8F9FA" },
      { name: "Nautical Blue", hex: "#1A237E" },
      { name: "Emerald Green", hex: "#004D40" },
    ],
    specs: {
      engine: "6.0L Bi-Turbo Handcrafted V12",
      horsepower: "621 HP @ 5,250 RPM",
      torque: "900 Nm @ 2,000-4,000 RPM",
      acceleration: "4.5 sec (0-100 km/h)",
      topSpeed: "250 km/h",
      transmission: "9G-TRONIC 9-Speed Automatic",
      fuelType: "High Octane 98",
      driveTrain: "4MATIC All-Wheel Drive with 10° Rear Axle Steer",
      consumption: "7.1 km/L",
      curbWeight: "2,350 kg",
    },
    description:
      "A masterpiece of bespoke craftsmanship. Featuring first-class rear executive lounge suite with champagne flute holders, refrigerated compartment, active road noise compensation through 30 Burmester 4D speakers, and electrically assisted comfort rear doors.",
    highlightFeatures: [
      "Burmester High-End 4D Surround Sound (1,750 Watts)",
      "Rear Executive Reclining Seats with Calf Rest Massage",
      "Two-Tone Hand-Painted Coachline Separation",
      "MBUX Augmented Reality Head-Up Display",
    ],
    receptionistRecommendation: "Recommended by Alexander Vance for sovereign leaders and global industrial titans.",
    stock: 2,
  },
  {
    id: "lamborghini-urus",
    type: "car",
    name: "Lamborghini Urus Performante",
    modelCode: "URUS-V8-PERF",
    tagline: "Super Sports Car Soul in a Luxury SUV Form",
    price: 230000,
    emiMonthly: 3950,
    image: "/images/cars/urus.jpg",
    featured: true,
    colors: [
      { name: "Giallo Auge Gold", hex: "#D4AF37" },
      { name: "Nero Nemesis Matte", hex: "#101114" },
      { name: "Bianco Monocerus", hex: "#F2F3F5" },
    ],
    specs: {
      engine: "4.0L Twin-Turbo V8",
      horsepower: "657 HP @ 6,000 RPM",
      torque: "850 Nm @ 2,250 RPM",
      acceleration: "3.3 sec (0-100 km/h)",
      topSpeed: "306 km/h",
      transmission: "8-Speed ANIMA Corsa Automatic",
      fuelType: "Premium 98 Octane",
      driveTrain: "Active Torque Vectoring All-Wheel Drive",
      consumption: "7.0 km/L",
      curbWeight: "2,150 kg",
    },
    description:
      "Extensive forged carbon-fiber bodywork, Akrapovič lightweight titanium exhaust standard, and a rally-bred driving mode engineered for commanding presence on Sunset Boulevard.",
    highlightFeatures: [
      "Akrapovič Lightweight Titanium Sports Exhaust",
      "Forged Carbon Fiber Hood & Aerodynamic Rear Spoiler",
      "Alcantara Nero Cosmus Cockpit with Hexagonal Stitching",
      "Carbon Ceramic Brakes with 10-Piston Front Calipers",
    ],
    receptionistRecommendation: "Recommended by Elena Rostova for bold performance collectors.",
    stock: 3,
  },
  {
    id: "porsche-911-gt3",
    type: "car",
    name: "Porsche 911 GT3",
    modelCode: "992-GT3-CL",
    tagline: "Pure Motorsport DNA Engineered for the Open Highway",
    price: 195000,
    emiMonthly: 3350,
    image: "/images/cars/porsche.jpg",
    featured: true,
    colors: [
      { name: "Shark Blue", hex: "#0288D1" },
      { name: "Guards Red", hex: "#D32F2F" },
      { name: "Racing Yellow", hex: "#FBC02D" },
      { name: "Jet Black Metallic", hex: "#0E0E10" },
    ],
    specs: {
      engine: "4.0L High-Revving Naturally Aspirated Boxer-6",
      horsepower: "502 HP @ 8,400 RPM",
      torque: "470 Nm @ 6,100 RPM",
      acceleration: "3.2 sec (0-100 km/h)",
      topSpeed: "318 km/h",
      transmission: "7-Speed Dual-Clutch Porsche Doppelkupplung (PDK)",
      fuelType: "Super Plus Petrol",
      driveTrain: "Rear-Wheel Drive with Rear-Axle Steering",
      consumption: "8.2 km/L",
      curbWeight: "1,435 kg",
    },
    description:
      "Forged directly on the Nürburgring Nordschleife. The 992 GT3 utilizes double-wishbone front axle geometry derived from the Le Mans-winning 911 RSR, carbon fiber swan-neck rear wing, and lightweight carbon ceramic composite brakes.",
    highlightFeatures: [
      "9,000 RPM Naturally Aspirated Engine Symphony",
      "Swan-Neck Aerodynamic Carbon Rear Wing",
      "Center-Lock Forged Monoblock Wheels in Satin Neodyme",
      "Full Carbon Fiber Bucket Racing Seats",
    ],
    receptionistRecommendation: "Recommended by Sophia Laurent for track enthusiasts and connoisseurs.",
    stock: 2,
  },
  {
    id: "escalade-v",
    type: "car",
    name: "Cadillac Escalade-V",
    modelCode: "ESCV-6.2SC-AWD",
    tagline: "The Pinnacle of American Monolithic Grandeur",
    price: 150000,
    emiMonthly: 2600,
    image: "/images/cars/escalade.jpg",
    featured: true,
    colors: [
      { name: "Black Raven", hex: "#080809" },
      { name: "Dark Emerald Metallic", hex: "#143224" },
      { name: "Argent Silver", hex: "#B0BEC5" },
      { name: "Radiant Red Tintcoat", hex: "#880E4F" },
    ],
    specs: {
      engine: "6.2L Hand-Built Supercharged V8",
      horsepower: "682 HP @ 6,000 RPM",
      torque: "885 Nm @ 4,400 RPM",
      acceleration: "4.3 sec (0-100 km/h)",
      topSpeed: "205 km/h",
      transmission: "10-Speed Heavy Duty Electronic Automatic",
      fuelType: "Premium 98 Octane",
      driveTrain: "Full-Time Active All-Wheel Drive with eLSD",
      consumption: "6.5 km/L",
      curbWeight: "2,820 kg",
    },
    description:
      "An apex predator among luxury SUVs. Hand-assembled with a 2.65L supercharger producing 682 horsepower, 38-inch curved OLED display cluster with twice the pixel density of a 4K TV, and AKG Studio Reference 36-speaker surround sound system.",
    highlightFeatures: [
      "Curved 38-inch Diagonal OLED Screen Architecture",
      "Magnetic Ride Control 4.0 with Air Ride Adaptive Suspension",
      "Exclusive V-Mode with Active Performance Quad Exhaust",
      "Semi-Aniline Full Leather with Massage and Seat Heating/Cooling",
    ],
    receptionistRecommendation: "Recommended by Elena Rostova for high-profile dignitaries and estate owners.",
    stock: 3,
  },
  {
    id: "ferrari-sf90-stradale",
    type: "car",
    name: "Ferrari SF90 Stradale Assetto Fiorano",
    modelCode: "F173-PHEV-V8",
    tagline: "1,000 CV Plug-In Hybrid Maranello Hyper-GT",
    price: 525000,
    emiMonthly: 8900,
    image: "/images/cars/ferrari.jpg",
    featured: true,
    colors: [
      { name: "Rosso Corsa", hex: "#D40000" },
      { name: "Nero Daytona", hex: "#0D0E11" },
      { name: "Giallo Modena", hex: "#F5C400" },
    ],
    specs: {
      engine: "4.0L Twin-Turbo V8 + Triple Electric Motors",
      horsepower: "986 HP @ 7,500 RPM",
      torque: "800 Nm @ 6,000 RPM",
      acceleration: "2.5 sec (0-100 km/h)",
      topSpeed: "340 km/h",
      transmission: "8-Speed F1 Dual-Clutch Gearbox",
      fuelType: "Hybrid 98 Octane + Li-Ion",
      driveTrain: "e-4WD with RAC-e Torque Vectoring",
      consumption: "11.0 km/L",
      curbWeight: "1,570 kg",
    },
    description:
      "Maranello's most powerful series-production supercar. Combines a 769 HP twin-turbo V8 with three electric motors for an astonishing 986 combined horsepower and 0-100 km/h in 2.5 seconds.",
    highlightFeatures: [
      "Assetto Fiorano Carbon-Fiber & Titanium Track Package",
      "16-inch Curved Digital HD Cockpit Display",
      "Active Shut-Off Gurney Rear Downforce System",
      "eManettino 4-Mode Hybrid Power Unit Selector",
    ],
    receptionistRecommendation: "Recommended by Sophia Laurent for apex hypercar collectors.",
    stock: 1,
  },
  {
    id: "bentley-continental-gt",
    type: "car",
    name: "Bentley Continental GT Speed W12",
    modelCode: "CONT-GT-W12-SPD",
    tagline: "Handcrafted British Grand Touring Perfection",
    price: 302000,
    emiMonthly: 5150,
    image: "/images/cars/bentley.jpg",
    featured: true,
    colors: [
      { name: "Onyx Black Metallic", hex: "#0A0A0D" },
      { name: "Verdant British Racing Green", hex: "#0F3822" },
      { name: "champagne Gold Satin", hex: "#D4AF37" },
    ],
    specs: {
      engine: "6.0L Twin-Turbocharged TSI W12",
      horsepower: "650 HP @ 5,000 RPM",
      torque: "900 Nm @ 1,500 RPM",
      acceleration: "3.5 sec (0-100 km/h)",
      topSpeed: "335 km/h",
      transmission: "8-Speed Dual-Clutch Automatic",
      fuelType: "Premium 98 Octane",
      driveTrain: "Active All-Wheel Drive with eLSD",
      consumption: "7.3 km/L",
      curbWeight: "2,273 kg",
    },
    description:
      "Crewe's most dynamic road car in history. Features the Bentley Rotating Display, Naim for Bentley 2,200W audio, diamond-in-diamond quilted leather hides, and 48V active anti-roll bars.",
    highlightFeatures: [
      "Three-Sided Bentley Rotating Dashboard Display",
      "Naim for Bentley 2,200W 18-Speaker Reference Audio",
      "Diamond-in-Diamond Mulliner Quilted Hide Interior",
      "Electronic All-Wheel Steering & Active Anti-Roll Control",
    ],
    receptionistRecommendation: "Recommended by Alexander Vance for effortless coastal grand touring.",
    stock: 2,
  },
  {
    id: "mercedes-amg-g63",
    type: "car",
    name: "Mercedes-AMG G 63 Grand Edition",
    modelCode: "W463-AMG-G63-GE",
    tagline: "Limited 1-of-1000 Kalahari Gold & Night Black Magno Icon",
    price: 215000,
    emiMonthly: 3650,
    image: "/images/cars/g63.jpg",
    featured: true,
    colors: [
      { name: "MANUFAKTUR Night Black Magno & Gold", hex: "#0B0C0E" },
      { name: "Kalahari Gold Magno", hex: "#D4AF37" },
    ],
    specs: {
      engine: "4.0L Handcrafted AMG Bi-Turbo V8",
      horsepower: "577 HP @ 6,000 RPM",
      torque: "850 Nm @ 2,500 RPM",
      acceleration: "4.5 sec (0-100 km/h)",
      topSpeed: "240 km/h",
      transmission: "AMG SPEEDSHIFT TCT 9G",
      fuelType: "Premium 98 Octane",
      driveTrain: "AMG Performance 4MATIC with 3 Differential Locks",
      consumption: "6.8 km/L",
      curbWeight: "2,560 kg",
    },
    description:
      "Finished in MANUFAKTUR Night Black Magno with Kalahari Gold Magno accents matching the VEYLORA Beverly Hills palette, 22-inch center-lock style forged gold wheels, and G-Manuscrito Nappa leather.",
    highlightFeatures: [
      "22-Inch AMG Forged Wheels in Tech Gold Finish",
      "Three 100% Mechanical Differential Locks",
      "Side-Exit AMG Performance Exhaust Pipes",
      "Carbon-Fiber & Copper-Thread Interior Trim",
    ],
    receptionistRecommendation: "Recommended by Elena Rostova for Beverly Hills boulevard dominance.",
    stock: 3,
  },
  {
    id: "civic-rs",
    type: "car",
    name: "Honda Civic RS Turbo",
    modelCode: "FE1-VTEC-RS",
    tagline: "Unleash Pure Turbocharged Exhilaration",
    price: 28000,
    emiMonthly: 495,
    image: "/images/cars/civic.jpg",
    featured: true,
    colors: [
      { name: "Ignite Red Metallic", hex: "#C0392B" },
      { name: "Sonic Gray Pearl", hex: "#78909C" },
      { name: "Crystal Black Pearl", hex: "#111113" },
      { name: "Platinum White Pearl", hex: "#F5F5F5" },
    ],
    specs: {
      engine: "1.5L DOHC VTEC Turbocharged 4-Cylinder",
      horsepower: "180 HP @ 6,000 RPM",
      torque: "240 Nm @ 1,700-4,500 RPM",
      acceleration: "7.5 sec (0-100 km/h)",
      topSpeed: "215 km/h",
      transmission: "M-CVT with Dual Paddle Shifters",
      fuelType: "Hi-Octane Petrol",
      driveTrain: "Front-Wheel Drive with Agile Handling Assist",
      consumption: "14.2 km/L Combined",
      curbWeight: "1,310 kg",
    },
    description:
      "The 11th Generation Honda Civic RS Turbo elevates sport executive driving with matte-black aerodynamic accents, dual chrome exhaust finishers, Honda SENSING suite, and Bose Premium 12-speaker acoustic architecture.",
    highlightFeatures: [
      "Honda SENSING Collision Mitigation & Lane Keeping",
      "Red Contrast Stitched Suede & Leather Upholstery",
      "Sport Mode Drive Selector with Throttle Remap",
      "Wireless Apple CarPlay & Ambient LED Illumination",
    ],
    receptionistRecommendation: "Recommended by Sophia Laurent for dynamic urban executives.",
    stock: 4,
  },
  {
    id: "corolla-grande",
    type: "car",
    name: "Toyota Corolla Altis Grande",
    modelCode: "E210-ALTIS-1.8G",
    tagline: "Timeless Prestige, Refined Comfort & Unmatched Reliability",
    price: 25500,
    emiMonthly: 450,
    image: "/images/cars/corolla.jpg",
    featured: true,
    colors: [
      { name: "Super White", hex: "#FFFFFF" },
      { name: "Attitude Black", hex: "#151619" },
      { name: "Phantom Brown", hex: "#4A3B32" },
      { name: "Silver Metallic", hex: "#CFD8DC" },
    ],
    specs: {
      engine: "1.8L Dual VVT-i 16-Valve DOHC",
      horsepower: "138 HP @ 6,400 RPM",
      torque: "173 Nm @ 4,000 RPM",
      acceleration: "9.6 sec (0-100 km/h)",
      topSpeed: "198 km/h",
      transmission: "7-Speed Sport Sequential Shiftmatic CVT-i",
      fuelType: "Super Unleaded Petrol",
      driveTrain: "Front-Wheel Drive",
      consumption: "14.5 km/L Highway",
      curbWeight: "1,275 kg",
    },
    description:
      "Crafted for executive prestige and plush ride serenity, the Corolla Altis Grande features panoramic electric sunroof, luxury leather seating, bi-beam LED headlights, cruise control, and Toyota's bulletproof engineering pedigree.",
    highlightFeatures: [
      "Electric Sunroof with Jam Protection",
      "9.0-inch High-Definition Floating Infotainment",
      "Paddle Shifter Sport Gear Command",
      "Dual Front SRS Airbags + ABS with EBD & Brake Assist",
    ],
    receptionistRecommendation: "Recommended by Alexander Vance for daily executive reliability.",
    stock: 6,
  },

  // ======================== BIKES (6 MODELS) ========================
  {
    id: "ducati-panigale-v4s",
    type: "bike",
    name: "Ducati Panigale V4 S",
    modelCode: "V4S-DESMO-CORSE",
    tagline: "Direct MotoGP Technology for Passionate Superbike Riders",
    price: 28000,
    emiMonthly: 495,
    image: "/images/bikes/ducati.jpg",
    featured: true,
    colors: [
      { name: "Ducati Red with Dark Stealth", hex: "#E51A24" },
      { name: "Stealth Black Carbon", hex: "#18191B" },
      { name: "Corse Racing White & Red", hex: "#F8F9FA" },
    ],
    specs: {
      engine: "1,103cc Desmosedici Stradale 90° V4 Counter-Rotating",
      horsepower: "215.5 HP @ 13,000 RPM",
      torque: "123.6 Nm @ 9,500 RPM",
      acceleration: "2.9 sec (0-100 km/h)",
      topSpeed: "305 km/h",
      transmission: "6-Speed with Ducati Quick Shift (DQS) EVO 2 Up/Down",
      fuelType: "Premium Unleaded 98",
      driveTrain: "Single-Sided Aluminum Swingarm",
      consumption: "13.2 km/L",
      curbWeight: "174 kg (Dry)",
    },
    description:
      "Born from Ducati Corse's championship-winning MotoGP squad. Equipped with smart Öhlins Smart EC 2.0 electronic suspension, double-profile aerodynamic carbon wings generating 30 kg of downforce at 270 km/h, and 5-inch TFT digital race cockpit.",
    highlightFeatures: [
      "Desmosedici Stradale Counter-Rotating Crank Engine",
      "Öhlins NPX 25/30 Pressurized Fork & TTX36 Shock",
      "Biplane Carbon Downforce Aerodynamic Wings",
      "Brembo Monobloc Stylema M4.30 4-Piston Calipers",
    ],
    receptionistRecommendation: "Recommended by Sophia Laurent for adrenaline purists seeking track supremacy.",
    stock: 2,
  },
  {
    id: "yamaha-r1m",
    type: "bike",
    name: "Yamaha YZF-R1M Carbon",
    modelCode: "R1M-CP4-TRACK",
    tagline: "The Uncompromising Factory Superbike Experience",
    price: 27500,
    emiMonthly: 485,
    image: "/images/bikes/yamaha.jpg",
    featured: true,
    colors: [
      { name: "Silver Blu Carbon Livery", hex: "#1565C0" },
      { name: "Tech Black Edition", hex: "#121214" },
    ],
    specs: {
      engine: "998cc Crossplane Inline-4 CP4 DOHC 16-Valve",
      horsepower: "200 HP @ 13,500 RPM",
      torque: "113.3 Nm @ 11,500 RPM",
      acceleration: "3.0 sec (0-100 km/h)",
      topSpeed: "299 km/h",
      transmission: "6-Speed Close-Ratio with Quick Shift System (QSS)",
      fuelType: "Super High Octane",
      driveTrain: "Deltabox Aluminum Frame with Magnesium Subframe",
      consumption: "13.9 km/L",
      curbWeight: "177 kg (Dry)",
    },
    description:
      "A limited-production track marvel clothed in raw polished carbon fiber and satin aluminum. Features Öhlins Electronic Racing Suspension (ERS), Communication Control Unit (CCU) with GPS data logging, and titanium connecting rods.",
    highlightFeatures: [
      "Full Carbon Fiber Fairing, Front Fender & Tail Cowl",
      "Öhlins Electronic Racing Suspension with Gas Chamber Forks",
      "GPS Data Logger for Lap Times & Lean Angle Analysis",
      "Titanium Exhaust System with Mid-Ship Muffler",
    ],
    receptionistRecommendation: "Recommended by Alexander Vance for precision riders demanding surgical control.",
    stock: 3,
  },
  {
    id: "bmw-m1000rr",
    type: "bike",
    name: "BMW M 1000 RR Competition",
    modelCode: "M1000RR-CARBON",
    tagline: "Bavarian M-Division Carbon WSBK Homologation Special",
    price: 36995,
    emiMonthly: 640,
    image: "/images/bikes/bmw.jpg",
    featured: true,
    colors: [
      { name: "Blackstorm Metallic / M Motorsport", hex: "#0E0F12" },
      { name: "Lightwhite Non-Metallic", hex: "#F4F5F7" },
    ],
    specs: {
      engine: "999cc ShiftCam Water/Oil-Cooled Inline-4",
      horsepower: "212 HP @ 14,500 RPM",
      torque: "113 Nm @ 11,000 RPM",
      acceleration: "3.1 sec (0-100 km/h)",
      topSpeed: "314 km/h",
      transmission: "6-Speed with Shift Assistant Pro",
      fuelType: "Super Unleaded 98",
      driveTrain: "M Endurance Chain with M Carbon Wheels",
      consumption: "14.5 km/L",
      curbWeight: "192 kg",
    },
    description:
      "The first motorcycle to bear the iconic BMW M badge. Fitted with M Carbon wheels, M Winglets generating 22.6 kg of downforce, titanium Pankl connecting rods, and a full Akrapovič titanium exhaust.",
    highlightFeatures: [
      "M Carbon Wheels & M Aero Wheel Covers",
      "Aerodynamic Carbon M Winglets (314 km/h Top Speed)",
      "Full Titanium Exhaust System",
      "6.5-Inch TFT Display with M GPS Laptrigger",
    ],
    receptionistRecommendation: "Recommended by Sophia Laurent for collectors of rare homologation superbikes.",
    stock: 2,
  },
  {
    id: "kawasaki-ninja-h2r",
    type: "bike",
    name: "Kawasaki Ninja H2 Carbon",
    modelCode: "ZX1002-SUPERCHARGED",
    tagline: "In-House Centrifugal Supercharged Hyperbike Engineering",
    price: 35500,
    emiMonthly: 615,
    image: "/images/bikes/kawasaki.jpg",
    featured: true,
    colors: [
      { name: "Mirror Coated Matte Spark Black", hex: "#141518" },
      { name: "Emerald Blazed Green Frame", hex: "#00A859" },
    ],
    specs: {
      engine: "998cc In-Line Four with Planetary Supercharger",
      horsepower: "228 HP @ 11,500 RPM",
      torque: "141.7 Nm @ 11,000 RPM",
      acceleration: "2.6 sec (0-100 km/h)",
      topSpeed: "331 km/h",
      transmission: "6-Speed Dog-Ring Transmission",
      fuelType: "Premium 98 Octane",
      driveTrain: "High-Tensile Steel Trellis Frame",
      consumption: "12.0 km/L",
      curbWeight: "238 kg",
    },
    description:
      "The only mass-produced supercharged hypersport motorcycle on Earth. Features a carbon-fiber upper cowl, self-healing silver-mirror paint, Brembo Stylema monobloc calipers, and an impeller spinning at 130,000 RPM.",
    highlightFeatures: [
      "Kawasaki Heavy Industries Centrifugal Supercharger",
      "MotoGP-Derived Dog-Ring Quick-Shift Transmission",
      "Self-Healing Mirror Coated Matte Black Paintwork",
      "Öhlins TTX36 Rear Shock & Brembo Stylema Brakes",
    ],
    receptionistRecommendation: "Recommended by Alexander Vance for unmatched straight-line acceleration.",
    stock: 1,
  },
  {
    id: "harley-fatboy",
    type: "bike",
    name: "Harley-Davidson Fat Boy 114",
    modelCode: "FLFBS-MILWAUKEE-114",
    tagline: "The Original Muscle Cruiser Icon with Incomparable Road Presence",
    price: 22500,
    emiMonthly: 395,
    image: "/images/bikes/harley.jpg",
    featured: true,
    colors: [
      { name: "Vivid Black", hex: "#0E0E10" },
      { name: "Industrial Gold", hex: "#D4AF37" },
      { name: "Midnight Crimson", hex: "#5C1D24" },
    ],
    specs: {
      engine: "1,868cc Milwaukee-Eight 114 V-Twin Air/Oil-Cooled",
      horsepower: "94 HP @ 5,020 RPM",
      torque: "155 Nm @ 3,250 RPM",
      acceleration: "4.1 sec (0-100 km/h)",
      topSpeed: "185 km/h",
      transmission: "6-Speed Cruise Drive",
      fuelType: "Premium 95+ Octane",
      driveTrain: "Carbon-Reinforced Belt Drive",
      consumption: "17.8 km/L",
      curbWeight: "317 kg",
    },
    description:
      "The undisputed heavyweight cruiser that revolutionized motorcycling. Features steamroller 160mm front and 240mm rear tyres mounted on solid-cast aluminum Lakester wheels, satin chrome engine casings, and thunderous 114-cubic-inch V-Twin torque.",
    highlightFeatures: [
      "Machined Solid-Cast Aluminum Lakester Disc Wheels",
      "1,868cc Milwaukee-Eight 114ci V-Twin Engine",
      "Satin Chrome Finishes Across Nacelle, Pipes & Covers",
      "Concealed Softail Rear Suspension with Hydraulic Preload Knob",
    ],
    receptionistRecommendation: "Recommended by Elena Rostova for epic Pacific Coast Highway cruises.",
    stock: 2,
  },
  {
    id: "honda-cg125",
    type: "bike",
    name: "Honda CG 125 Special Edition",
    modelCode: "CG125-SE-5SPD",
    tagline: "The Immortal Sound of Unyielding Power & Heritage",
    price: 4500,
    emiMonthly: 95,
    image: "/images/bikes/cg125.jpg",
    featured: true,
    colors: [
      { name: "Black Golden Edition", hex: "#111111" },
      { name: "Gloss Radiant Red", hex: "#E74C3C" },
      { name: "Midnight Navy", hex: "#1A237E" },
    ],
    specs: {
      engine: "124.1cc 4-Stroke Air-Cooled OHV Single Cylinder",
      horsepower: "11 HP @ 8,500 RPM",
      torque: "9.5 Nm @ 7,500 RPM",
      acceleration: "11.2 sec (0-80 km/h)",
      topSpeed: "110 km/h",
      transmission: "5-Speed Constant Mesh Gearbox",
      fuelType: "Standard Petrol",
      driveTrain: "Enclosed Roller Chain Final Drive",
      consumption: "45 km/L",
      curbWeight: "100 kg (Dry)",
    },
    description:
      "The undisputed heritage icon of two-wheel durability. The Honda CG 125 Special Edition features self-start convenience, a 5-speed transmission, distinctive chrome megaphone silencer note, and gold-accented tank graphics.",
    highlightFeatures: [
      "Self Start + Kick Starter Dual Ignition",
      "5-Speed Smooth Overdrive Transmission",
      "Teardrop Aerodynamic Fuel Tank with Gold Wings",
      "Heavy Duty Telescopic Front Shock Absorbers",
    ],
    receptionistRecommendation: "Recommended by Elena Rostova for heritage collectors and everyday reliability.",
    stock: 12,
  },
];

export function getVehicleById(id: string): Vehicle | undefined {
  return VEHICLES.find((v) => v.id.toLowerCase() === id.toLowerCase());
}

export function getVehiclesByType(type: "car" | "bike"): Vehicle[] {
  return VEHICLES.filter((v) => v.type === type);
}

export function formatPrice(price: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(price);
}
