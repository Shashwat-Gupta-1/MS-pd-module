import type { ProfileData, Photo } from './types';

export const initialProfileData: ProfileData = {
    borrower: {
        title: "Borrower Details", icon: 'User',
        fields: {
            name: { value: '', required: true, label: 'Full Name', type: 'text' },
            phone: { value: '', required: true, label: 'Mobile Number', type: 'text' },
            email: { value: '', required: false, label: 'Email Address', type: 'text' },
            dob: { value: '', required: true, label: 'Date of Birth', type: 'date' },
            pan: { value: '', required: true, label: 'PAN', type: 'text' },
            aadhaar: { value: '', required: true, label: 'Aadhaar (Masked)', type: 'text' }
        }
    },
    business: {
        title: "Employment / Business", icon: 'Briefcase',
        fields: {
            empType: { value: '', required: true, label: 'Employment Type', type: 'select', options: ['Self-employed', 'Salaried', 'Daily Wage'] },
            category: { value: '', required: true, label: 'Business Category', type: 'select', options: ['Retail / Trading', 'Services / Repairs', 'Manufacturing / Job-Work'] },
            yearsInBiz: { value: '', required: true, label: 'Years in Operation', type: 'text' },
            premises: { value: '', required: true, label: 'Premises Ownership', type: 'select', options: ['Owned', 'Rented', 'Leased', 'Parental'] }
        }
    }
};

export const initialPhotos: Photo[] = [
    { id: 'p1', category: 'Stock & Shelf Inventory', status: 'missing' },
    { id: 'p2', category: 'Shop Front & Name Board', status: 'missing' },
    { id: 'p3', category: 'Billing Counter & UPI QR', status: 'missing' },
    { id: 'p4', category: 'Storage Godown', status: 'missing' },
    { id: 'p5', category: 'Collateral & Residence', status: 'missing' },
    { id: 'p6', category: 'Borrower Live Photo', status: 'missing' }
];

export const samplePresets = {
    salariedPrivate: (): ProfileData => ({
        borrower: {
            title: "Borrower Details", icon: 'User',
            fields: {
                name: { value: 'Aakash Sharma', required: true, label: 'Full Name', type: 'text' },
                phone: { value: '9829012345', required: true, label: 'Mobile Number', type: 'text' },
                email: { value: 'aakash.sharma@example.com', required: false, label: 'Email Address', type: 'text' },
                dob: { value: '1990-05-12', required: true, label: 'Date of Birth', type: 'date' },
                pan: { value: 'ABCPS1234F', required: true, label: 'PAN', type: 'text' },
                aadhaar: { value: 'XXXX-XXXX-9812', required: true, label: 'Aadhaar (Masked)', type: 'text' },
                monthlyIncome: { value: '45000', required: true, label: 'Declared Monthly Income (INR)', type: 'text' }
            }
        },
        business: {
            title: "Employment Details", icon: 'Briefcase',
            fields: {
                employmentType: { value: 'Salaried', required: true, label: 'Employment Type', type: 'select', options: ['Salaried', 'Self-employed', 'Daily Wage'] },
                subCategory: { value: 'Private Corporate (Service/Tech)', required: true, label: 'Sub Category', type: 'text' },
                employerName: { value: 'Infosys BPM Ltd', required: true, label: 'Employer / Company Name', type: 'text' },
                yearsInJob: { value: '4', required: true, label: 'Years in Current Job', type: 'text' },
                modeOfSalary: { value: 'Bank Transfer (NEFT/IMPS)', required: true, label: 'Salary Credit Mode', type: 'text' },
                requestedAmount: { value: '300000', required: true, label: 'Requested Loan Amount (INR)', type: 'text' },
                tenureMonths: { value: '36', required: true, label: 'Tenure (Months)', type: 'text' }
            }
        }
    }),

    salariedGovt: (): ProfileData => ({
        borrower: {
            title: "Borrower Details", icon: 'User',
            fields: {
                name: { value: 'Sunita Meena', required: true, label: 'Full Name', type: 'text' },
                phone: { value: '9829054321', required: true, label: 'Mobile Number', type: 'text' },
                email: { value: 'sunita.meena@rajasthan.gov.in', required: false, label: 'Email Address', type: 'text' },
                dob: { value: '1982-11-20', required: true, label: 'Date of Birth', type: 'date' },
                pan: { value: 'XYZPG5678K', required: true, label: 'PAN', type: 'text' },
                aadhaar: { value: 'XXXX-XXXX-4532', required: true, label: 'Aadhaar (Masked)', type: 'text' },
                monthlyIncome: { value: '62000', required: true, label: 'Declared Monthly Income (INR)', type: 'text' }
            }
        },
        business: {
            title: "Employment Details", icon: 'Briefcase',
            fields: {
                employmentType: { value: 'Salaried', required: true, label: 'Employment Type', type: 'select', options: ['Salaried', 'Self-employed', 'Daily Wage'] },
                subCategory: { value: 'Government / PSU Staff', required: true, label: 'Sub Category', type: 'text' },
                employerName: { value: 'Department of Secondary Education, Rajasthan', required: true, label: 'Employer / Department', type: 'text' },
                yearsInJob: { value: '11', required: true, label: 'Years in Service', type: 'text' },
                modeOfSalary: { value: 'Treasury Bank Credit', required: true, label: 'Salary Credit Mode', type: 'text' },
                requestedAmount: { value: '500000', required: true, label: 'Requested Loan Amount (INR)', type: 'text' },
                tenureMonths: { value: '48', required: true, label: 'Tenure (Months)', type: 'text' }
            }
        }
    }),

    selfEmployed: (): ProfileData => ({
        borrower: {
            title: "Borrower Details", icon: 'User',
            fields: {
                name: { value: 'Rajesh Kumar', required: true, label: 'Full Name', type: 'text' },
                phone: { value: '9876543210', required: true, label: 'Mobile Number', type: 'text' },
                email: { value: '', required: false, label: 'Email Address', type: 'text' },
                dob: { value: '1985-08-15', required: true, label: 'Date of Birth', type: 'date' },
                pan: { value: 'ABCDE1234F', required: true, label: 'PAN', type: 'text' },
                aadhaar: { value: 'XXXX-XXXX-1234', required: true, label: 'Aadhaar (Masked)', type: 'text' },
                monthlyIncome: { value: '55000', required: true, label: 'Declared Monthly Income (INR)', type: 'text' }
            }
        },
        business: {
            title: "Business Details", icon: 'Briefcase',
            fields: {
                employmentType: { value: 'Self-employed', required: true, label: 'Employment Type', type: 'select', options: ['Salaried', 'Self-employed', 'Daily Wage'] },
                subCategory: { value: 'Kirana / Grocery Retail Store', required: true, label: 'Business Category', type: 'select', options: ['Kirana / Grocery Retail Store', 'Dairy Farming & Cattle', 'Garment & Tailoring Unit'] },
                businessName: { value: 'Shri Ram Kirana & General Store', required: true, label: 'Firm / Trade Name', type: 'text' },
                yearsInBiz: { value: '6', required: true, label: 'Years in Operation', type: 'text' },
                premises: { value: 'Rented', required: true, label: 'Premises Ownership', type: 'select', options: ['Owned', 'Rented', 'Leased', 'Parental'] },
                requestedAmount: { value: '400000', required: true, label: 'Requested Loan Amount (INR)', type: 'text' },
                tenureMonths: { value: '36', required: true, label: 'Tenure (Months)', type: 'text' }
            }
        }
    })
};

