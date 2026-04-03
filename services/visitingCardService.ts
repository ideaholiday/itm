
import { VisitingCardContact } from '../types';
import { dbHelper } from './firestoreHelper';
import { extractBusinessCardData } from './geminiService';
import ExcelJS from 'exceljs';
import { httpsCallable } from 'firebase/functions';
import { functions } from './firebase';

const COLLECTION = 'visiting_card_contacts';

interface SendVisitingCardEmailPayload {
  to: string;
  subject: string;
  body: string;
  contactName?: string;
}

interface SendVisitingCardWhatsAppPayload {
  phone: string;
  message: string;
}

class VisitingCardService {

  // --- AI LOGIC ---

  /**
   * Scans the card using Gemini Multimodal AI.
   * @param frontImageBase64 Base64 string of front image
   * @param backImageBase64 Base64 string of back image (optional)
   */
  async scanCard(frontImageBase64: string, backImageBase64?: string | null): Promise<Partial<VisitingCardContact> & { emails?: string[] }> {
    try {
      const response = await fetch('/api/v1/admin/visiting-cards/scan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ frontImage: frontImageBase64, backImage: backImageBase64 })
      });

      if (!response.ok) {
        const err = await response.json();
        throw new Error(err.error || "Failed to scan card via server");
      }

      const data = await response.json();

      const emails = data.emails && Array.isArray(data.emails) ? data.emails : (data.email ? [data.email] : []);
      const combinedEmail = emails.map((e: string) => e.trim()).filter(Boolean).join(', ');

      return {
        name: data.name || '',
        company: data.company || '',
        mobile: data.mobile || '',
        email: combinedEmail,
        website: data.website || '',
        address: data.address || '',
        designation: data.designation || '',
        services: data.services || '',
        // @ts-ignore
        _rawEmails: emails
      };
    } catch (error: any) {
      console.error("AI Scan Failed:", error);
      throw error;
    }
  }

  // --- DATABASE OPERATIONS ---

  async saveContact(contact: VisitingCardContact): Promise<void> {
    await dbHelper.save(COLLECTION, contact);
  }

  async getContactsByStaff(staffId: string): Promise<VisitingCardContact[]> {
    return await dbHelper.getWhere<VisitingCardContact>(COLLECTION, 'createdByStaffId', '==', staffId);
  }

  async getAllContacts(): Promise<VisitingCardContact[]> {
    // For Admin
    return await dbHelper.getAll<VisitingCardContact>(COLLECTION);
  }

  async deleteContact(id: string): Promise<void> {
    await dbHelper.delete(COLLECTION, id);
  }

  async updateContactTemplates(
    contact: VisitingCardContact,
    templates: Pick<VisitingCardContact, 'whatsappMessageTemplate' | 'emailSubjectTemplate' | 'emailBodyTemplate'>
  ): Promise<VisitingCardContact> {
    const updatedContact: VisitingCardContact = {
      ...contact,
      ...templates,
      updatedAt: new Date().toISOString()
    };

    await this.saveContact(updatedContact);
    return updatedContact;
  }

  getPrimaryPhoneNumber(mobile?: string): string {
    return (mobile || '')
      .split(',')
      .map(value => value.trim())
      .find(Boolean) || '';
  }

  getPrimaryEmail(email?: string): string {
    return (email || '')
      .split(',')
      .map(value => value.trim())
      .find(Boolean) || '';
  }

  buildWhatsAppLink(phone: string, message: string): string {
    const sanitizedPhone = phone.replace(/[^\d]/g, '');
    const encodedMessage = encodeURIComponent(message || '');
    return `https://wa.me/${sanitizedPhone}?text=${encodedMessage}`;
  }

  async sendWhatsApp(payload: SendVisitingCardWhatsAppPayload): Promise<{ success: boolean; message: string }> {
    const response = await fetch('/api/v1/admin/visiting-cards/whatsapp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || 'Failed to send WhatsApp message.');
    }

    return {
      success: !!data.success,
      message: data.message || 'WhatsApp message sent successfully.'
    };
  }

  async sendEmail(payload: SendVisitingCardEmailPayload): Promise<{ success: boolean; message: string }> {
    const response = await fetch('/api/v1/admin/visiting-cards/email', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || 'Failed to send email.');
    }

    return {
      success: !!data.success,
      message: data.message || 'Email sent successfully.'
    };
  }

  // --- EXPORT LOGIC ---

  async exportToCSV(contacts: VisitingCardContact[]) {
    const header = ["Name", "Company", "Mobile", "Email", "Designation", "Category", "Address", "Website", "Priority", "Image URL"];
    const rows = contacts.map(c => [
      `"${c.name}"`, `"${c.company}"`, `"${c.mobile}"`, c.email, `"${c.designation}"`, c.category, `"${c.address.replace(/\n/g, ' ')}"`, c.website, c.priority, c.frontImageUrl
    ]);

    const csvContent = "data:text/csv;charset=utf-8," + [header.join(','), ...rows.map(r => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.href = encodedUri;
    link.download = `Contacts_${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  async exportToExcel(contacts: VisitingCardContact[]) {
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet('Visiting Cards');

    // De-duplicate contacts: Group by normalized Name + Company
    const uniqueMap = new Map<string, VisitingCardContact>();
    contacts.forEach(c => {
      const key = `${c.name.trim()}_${c.company.trim()}`.toLowerCase().replace(/\s/g, '');
      const existing = uniqueMap.get(key);
      if (!existing) {
        uniqueMap.set(key, c);
      } else {
        // Keep the more "complete" record (one with more fields/longer strings)
        const currentScore = [c.email, c.mobile, c.designation, c.address, c.website, c.services, c.notes]
          .reduce((acc, val) => acc + (val ? val.length : 0), 0);
        const existingScore = [existing.email, existing.mobile, existing.designation, existing.address, existing.website, existing.services, existing.notes]
          .reduce((acc, val) => acc + (val ? val.length : 0), 0);
        
        if (currentScore > existingScore) {
          uniqueMap.set(key, c);
        }
      }
    });

    const uniqueContacts = Array.from(uniqueMap.values());

    // Find max emails and mobiles to create dynamic columns
    let maxEmails = 1;
    let maxMobiles = 1;

    uniqueContacts.forEach(c => {
      const emailCount = c.email ? c.email.split(',').length : 0;
      const mobileCount = c.mobile ? c.mobile.split(',').length : 0;
      if (emailCount > maxEmails) maxEmails = emailCount;
      if (mobileCount > maxMobiles) maxMobiles = mobileCount;
    });

    const columns: any[] = [
      { header: 'Name', key: 'name', width: 25 },
      { header: 'Company', key: 'company', width: 25 },
      { header: 'Designation', key: 'designation', width: 20 },
      { header: 'Category', key: 'category', width: 15 },
    ];

    // Add dynamic Email columns
    for (let i = 1; i <= maxEmails; i++) {
      columns.push({ header: `Email ${i}`, key: `email_${i}`, width: 25 });
    }

    // Add dynamic Mobile columns
    for (let i = 1; i <= maxMobiles; i++) {
      columns.push({ header: `Mobile ${i}`, key: `mobile_${i}`, width: 20 });
    }

    columns.push(
      { header: 'Address', key: 'address', width: 30 },
      { header: 'Website', key: 'website', width: 20 },
      { header: 'Priority', key: 'priority', width: 10 },
      { header: 'Created Date', key: 'created', width: 15 },
    );

    sheet.columns = columns;

    uniqueContacts.forEach(c => {
      const emails = c.email ? c.email.split(',').map(e => e.trim()) : [];
      const mobiles = c.mobile ? c.mobile.split(',').map(m => m.trim()) : [];

      const rowData: any = {
        name: c.name,
        company: c.company,
        designation: c.designation,
        category: c.category,
        address: c.address,
        website: c.website,
        priority: c.priority,
        created: new Date(c.createdAt).toLocaleDateString()
      };

      // Fill dynamic email columns
      for (let i = 1; i <= maxEmails; i++) {
        rowData[`email_${i}`] = emails[i - 1] || '';
      }

      // Fill dynamic mobile columns
      for (let i = 1; i <= maxMobiles; i++) {
        rowData[`mobile_${i}`] = mobiles[i - 1] || '';
      }

      sheet.addRow(rowData);
    });

    const buffer = await workbook.xlsx.writeBuffer();
    const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `Contacts_${new Date().toISOString().split('T')[0]}.xlsx`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }
}

export const visitingCardService = new VisitingCardService();
