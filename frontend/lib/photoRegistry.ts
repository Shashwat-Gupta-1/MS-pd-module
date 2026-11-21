import type { Photo } from './types';

export const OCCUPATION_PHOTO_REGISTRY: Record<string, string[]> = {
    // 1. Salaried - Private Corporate / IT / MNC
    salaried_private: [
        'Employee ID Card & Desk/Workstation',
        'Office Building Entrance & Signage',
        'Salary Slip / Bank Statement Document',
        'Residence & Neighborhood Exterior',
        'Borrower Live Photo (KYC)'
    ],

    // 2. Salaried - Government / PSU / Defense
    salaried_govt: [
        'Govt Official ID Card & Department Order',
        'Govt Department / Office Main Gate',
        'Quarter / Official Residence Gate',
        'Salary Slip / Pension / GPF Record',
        'Borrower Live Photo (KYC)'
    ],

    // 3. Retail / Kirana / General Provisions
    retail: [
        'Shop Front & Name Board',
        'Stock & Shelf Inventory',
        'Billing Counter & UPI QR',
        'Backroom / Storage Godown',
        'Residence & Collateral Exterior',
        'Borrower Live Photo (KYC)'
    ],

    // 4. Dairy Farming & Cattle
    dairy: [
        'Cattle & Livestock Herd',
        'Cattle Shed & Feed Area',
        'Milk Chilling / Collection Slip & Canisters',
        'Residence / Collateral Property',
        'Borrower Live Photo (KYC)'
    ],

    // 5. Garment & Tailoring Unit
    garments: [
        'Sewing & Overlock Machines',
        'Fabric Rolls & Finished Garments',
        'Shop Front / Workshop Board',
        'Residence / Collateral Property',
        'Borrower Live Photo (KYC)'
    ],

    // 6. Manufacturing / Workshop / Fabrication
    manufacturing: [
        'Factory / Workshop Signboard & Entrance',
        'Machinery & Active Production Floor',
        'Raw Material & Finished Goods Yard',
        'Electricity Meter / Substation Panel',
        'Residence / Premises Exterior',
        'Borrower Live Photo (KYC)'
    ],

    // 7. Services / Repairs / Auto
    services: [
        'Service Center / Shop Front & Board',
        'Diagnostic Tools & Workbench Area',
        'Spare Parts Inventory & Job Cards',
        'Customer Waiting & Billing Counter',
        'Residence / Collateral Exterior',
        'Borrower Live Photo (KYC)'
    ],

    // Baseline fallbacks
    salaried_general: [
        'Employee ID Card & Workplace Entry',
        'Office Desk / Premises View',
        'Pay Slip / Proof of Employment',
        'Residence Exterior',
        'Borrower Live Photo (KYC)'
    ],
    business_general: [
        'Business Premise Entrance & Signage',
        'Primary Commercial Activity / Work Area',
        'Inventory / Equipment / Tools',
        'Billing / Cash Register / UPI QR',
        'Residence / Collateral Exterior',
        'Borrower Live Photo (KYC)'
    ]
};

export function getRequiredPhotosForOccupation(empType?: string, subCat?: string): Photo[] {
    const rawEmp = String(empType || '').trim().toLowerCase();
    const rawSub = String(subCat || '').trim().toLowerCase();

    let matchedKey = 'business_general';

    if (rawEmp.includes('salari')) {
        if (rawSub.includes('gov') || rawSub.includes('psu') || rawSub.includes('state') || rawSub.includes('rail')) {
            matchedKey = 'salaried_govt';
        } else if (rawSub.includes('priv') || rawSub.includes('corp') || rawSub.includes('tech') || rawSub.includes('ltd') || rawSub.includes('info')) {
            matchedKey = 'salaried_private';
        } else {
            matchedKey = 'salaried_general';
        }
    } else {
        if (rawSub.includes('dairy') || rawSub.includes('cattle') || rawSub.includes('cow') || rawSub.includes('milk') || rawSub.includes('farm')) {
            matchedKey = 'dairy';
        } else if (rawSub.includes('garm') || rawSub.includes('tailor') || rawSub.includes('cloth') || rawSub.includes('apparel') || rawSub.includes('stitch')) {
            matchedKey = 'garments';
        } else if (rawSub.includes('manuf') || rawSub.includes('factory') || rawSub.includes('fabricat') || rawSub.includes('unit')) {
            matchedKey = 'manufacturing';
        } else if (rawSub.includes('serv') || rawSub.includes('repair') || rawSub.includes('auto') || rawSub.includes('mechanic')) {
            matchedKey = 'services';
        } else if (rawSub.includes('kirana') || rawSub.includes('retail') || rawSub.includes('grocer') || rawSub.includes('store') || rawSub.includes('shop') || rawSub.includes('trade')) {
            matchedKey = 'retail';
        } else {
            matchedKey = 'business_general';
        }
    }

    const categories = OCCUPATION_PHOTO_REGISTRY[matchedKey] || OCCUPATION_PHOTO_REGISTRY.business_general;

    return categories.map((cat, idx) => ({
        id: `p_${idx + 1}`,
        category: cat,
        status: 'missing'
    }));
}

