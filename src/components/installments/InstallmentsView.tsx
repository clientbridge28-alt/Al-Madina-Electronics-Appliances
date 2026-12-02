import React, { useState, useMemo, useEffect } from 'react';
import {
  Plus, Search, CheckCircle, Clock, X, Edit3, AlertCircle,
  CalendarClock, MessageSquare, Handshake, Send, Loader2, Camera, UserPlus, Trash2, FileSpreadsheet
} from 'lucide-react';
import {
  getInstallmentAccounts,
  getUnpaidOverdueMonthsCount,
  createInstallmentAccount,
  receiveInstallmentPayment,
  closeInstallmentAccountEarly,
  updateInstallmentAccountDetails,
  rescheduleInstallmentPlan,
  getInstallmentCommitments,
  saveInstallmentCommitment,
  updateCommitmentStatus,
  getCustomers,
  saveCustomer,
  getProducts,
  getEmployees,
  getSettings,
  subscribeToDatabase,
} from '../../services/storage';
import { Customer, InstallmentAccount, InstallmentCommitment, InstallmentScheduleItem } from '../../types/erp';
import { Badge } from '../common/Badge';
import { authorizedApiFetch } from '../../services/firebase';
import { useAuth } from '../../context/AuthContext';
import { exportInstallmentsToExcel } from '../../services/excelService';

async function compressPhotoToDataUrl(file: File, maxDim = 480, quality = 0.65): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read selected image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file selected.'));
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas compression unavailable in this browser.'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        resolve(dataUrl);
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

export const InstallmentsView: React.FC = () => {
  const { can } = useAuth();
  const [, setDbTick] = useState(0);
  useEffect(() => subscribeToDatabase(() => setDbTick(t => t + 1)), []);

  const installments = getInstallmentAccounts();
  const commitments = getInstallmentCommitments();
  const customers = getCustomers();
  const products = getProducts();
  const employees = getEmployees();
  const settings = getSettings();

  const [viewMode, setViewMode] = useState<'accounts' | 'dueSchedule' | 'commitments'>('accounts');
  const [dueFilter, setDueFilter] = useState<'all' | 'overdue' | 'today' | 'week'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Active' | 'Overdue' | 'Completed' | 'Closed Early'>('All');
  const [minOverdueMonths, setMinOverdueMonths] = useState<number>(0);
  const [subAreaFilter, setSubAreaFilter] = useState<string>('All');
  const [notice, setNotice] = useState<{ type: 'error' | 'success'; text: string } | null>(null);
  const [modalError, setModalError] = useState<string>('');

  // Modals
  const [showNewModal, setShowNewModal] = useState(false);
  const [showQuickCustomerModal, setShowQuickCustomerModal] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [showCloseModal, setShowCloseModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showRescheduleModal, setShowRescheduleModal] = useState(false);
  const [showCommitmentModal, setShowCommitmentModal] = useState(false);
  const [showSmsModal, setShowSmsModal] = useState(false);
  const [selectedAccount, setSelectedAccount] = useState<InstallmentAccount | null>(null);

  // Quick New Customer inline modal state
  const [qcName, setQcName] = useState('');
  const [qcFatherName, setQcFatherName] = useState('');
  const [qcPhone, setQcPhone] = useState('');
  const [qcCnic, setQcCnic] = useState('');
  const [qcAddress, setQcAddress] = useState('');
  const [qcSector, setQcSector] = useState('');
  const [qcSubArea, setQcSubArea] = useState('');

  // Early Closure & Edit state
  const [settlementAmount, setSettlementAmount] = useState<number>(0);
  const [settlementMethod, setSettlementMethod] = useState<'Cash' | 'Bank' | 'Cheque'>('Cash');
  const [settlementNotes, setSettlementNotes] = useState('');
  const [editCustomerFatherName, setEditCustomerFatherName] = useState('');
  const [editGuarantorName, setEditGuarantorName] = useState('');
  const [editGuarantorFatherName, setEditGuarantorFatherName] = useState('');
  const [editGuarantorPhone, setEditGuarantorPhone] = useState('');
  const [editGuarantorCnic, setEditGuarantorCnic] = useState('');
  const [editGuarantorRel, setEditGuarantorRel] = useState('');
  const [editGuarantorAddress, setEditGuarantorAddress] = useState('');
  const [editGuarantor2Name, setEditGuarantor2Name] = useState('');
  const [editGuarantor2FatherName, setEditGuarantor2FatherName] = useState('');
  const [editGuarantor2Phone, setEditGuarantor2Phone] = useState('');
  const [editGuarantor2Cnic, setEditGuarantor2Cnic] = useState('');
  const [editGuarantor2Rel, setEditGuarantor2Rel] = useState('');
  const [editGuarantor2Address, setEditGuarantor2Address] = useState('');
  const [editLocationSector, setEditLocationSector] = useState('');
  const [editSubArea, setEditSubArea] = useState('');
  const [editMobile2, setEditMobile2] = useState('');
  const [editProfession, setEditProfession] = useState('');
  const [editReferenceName, setEditReferenceName] = useState('');
  const [editOfficerName, setEditOfficerName] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [editCustomerPhoto, setEditCustomerPhoto] = useState('');

  // Reschedule state
  const [rescheduleTenure, setRescheduleTenure] = useState<number>(6);
  const [rescheduleStartDate, setRescheduleStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [rescheduleReason, setRescheduleReason] = useState('');

  // Commitment state
  const [commitDate, setCommitDate] = useState(new Date().toISOString().split('T')[0]);
  const [commitAmount, setCommitAmount] = useState<number>(0);
  const [commitNotes, setCommitNotes] = useState('');

  // SMS state
  const [smsRecipients, setSmsRecipients] = useState<{ name: string; phone: string }[]>([]);
  const [smsMessage, setSmsMessage] = useState('');
  const [smsSending, setSmsSending] = useState(false);
  const [smsError, setSmsError] = useState('');

  // New Installment form
  const [accountNumberInput, setAccountNumberInput] = useState(
    () => `INST-${new Date().getFullYear()}-${Date.now().toString().slice(-4)}`
  );
  const [customerId, setCustomerId] = useState(customers[0]?.id || '');
  const [customerFatherName, setCustomerFatherName] = useState(customers[0]?.fatherName || '');
  const [customerPhoto, setCustomerPhoto] = useState('');
  const [productId, setProductId] = useState(products[0]?.id || '');
  const [selectedSerial, setSelectedSerial] = useState('');
  const [slipNo, setSlipNo] = useState('');
  const [locationSector, setLocationSector] = useState('');
  const [subArea, setSubArea] = useState('');
  const [mobile2, setMobile2] = useState('');
  const [profession, setProfession] = useState('');
  const [referenceName, setReferenceName] = useState('');
  const [cashPrice, setCashPrice] = useState(products[0]?.retailPrice || 135000);
  const [downPayment, setDownPayment] = useState(35000);
  const [markupPercent, setMarkupPercent] = useState(settings.defaultMarkupRate || 20);
  const [durationMonths, setDurationMonths] = useState(12);
  const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [guarantor1Name, setGuarantor1Name] = useState('');
  const [guarantor1FatherName, setGuarantor1FatherName] = useState('');
  const [guarantor1Phone, setGuarantor1Phone] = useState('');
  const [guarantor1Cnic, setGuarantor1Cnic] = useState('');
  const [guarantor1Rel, setGuarantor1Rel] = useState('');
  const [guarantor1Address, setGuarantor1Address] = useState('');
  const [guarantor2Name, setGuarantor2Name] = useState('');
  const [guarantor2FatherName, setGuarantor2FatherName] = useState('');
  const [guarantor2Phone, setGuarantor2Phone] = useState('');
  const [guarantor2Cnic, setGuarantor2Cnic] = useState('');
  const [guarantor2Rel, setGuarantor2Rel] = useState('');
  const [guarantor2Address, setGuarantor2Address] = useState('');
  const [recoveryOfficerId, setRecoveryOfficerId] = useState(employees[3]?.id || employees[0]?.id || '');

  const selectedCustomerObj = useMemo(
    () => customers.find(c => c.id === customerId),
    [customers, customerId]
  );

  useEffect(() => {
    if (!customerId && customers.length > 0) {
      setCustomerId(customers[0].id);
      setCustomerFatherName(customers[0].fatherName || '');
    }
  }, [customers, customerId]);

  useEffect(() => {
    if (!productId && products.length > 0) {
      const first = products[0];
      setProductId(first.id);
      setCashPrice(first.retailPrice);
      setDownPayment(Math.round(first.retailPrice * 0.25));
      const firstSerial = first.serials?.find(s => s.status === 'In Stock')?.serialNumber || '';
      setSelectedSerial(firstSerial);
    }
  }, [products, productId]);

  useEffect(() => {
    if (!recoveryOfficerId && employees.length > 0) {
      setRecoveryOfficerId(employees[3]?.id || employees[0].id);
    }
  }, [employees, recoveryOfficerId]);

  // Payment form
  const [paymentAmount, setPaymentAmount] = useState<number>(0);
  const [paymentMethod, setPaymentMethod] = useState<'Cash' | 'Bank' | 'Cheque'>('Cash');
  const [paymentRemarks, setPaymentRemarks] = useState('');
  const [lastReceiptNo, setLastReceiptNo] = useState<string | null>(null);

  const financedAmount = Math.max(0, cashPrice - downPayment);
  const markupAmount = Math.round((financedAmount * markupPercent) / 100);
  const totalFinancedPayable = financedAmount + markupAmount;
  const monthlyInstallment = Math.round(totalFinancedPayable / Math.max(1, durationMonths));
  const totalPayableWithDown = totalFinancedPayable + downPayment;

  const handleCustomerChange = (cId: string) => {
    setCustomerId(cId);
    const cust = customers.find(c => c.id === cId);
    setCustomerFatherName(cust?.fatherName || '');
    if (cust?.locationSector) setLocationSector(cust.locationSector);
    if (cust?.subArea) setSubArea(cust.subArea);
  };

  const handleProductChange = (pId: string) => {
    setProductId(pId);
    const prod = products.find(p => p.id === pId);
    if (prod) {
      setCashPrice(prod.retailPrice);
      setDownPayment(Math.round(prod.retailPrice * 0.25));
      const firstSerial = prod.serials?.find(s => s.status === 'In Stock')?.serialNumber || '';
      setSelectedSerial(firstSerial);
    }
  };

  const handlePhotoFileSelect = async (
    e: React.ChangeEvent<HTMLInputElement>,
    setter: (dataUrl: string) => void
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setModalError('');
    try {
      const compressed = await compressPhotoToDataUrl(file);
      if (compressed.length > 170000) {
        setModalError('Photo still too large after compression. Please choose a smaller photo.');
        return;
      }
      setter(compressed);
    } catch (err: any) {
      setModalError(err?.message || 'Failed to process photo.');
    } finally {
      e.target.value = '';
    }
  };

  const handleQuickCreateCustomer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!qcName.trim() || !qcPhone.trim()) {
      setModalError('Customer Name and Phone are required.');
      return;
    }
    const newId = `CUST-${Date.now().toString().slice(-5)}`;
    const newCust: Customer = {
      id: newId,
      name: qcName.trim(),
      fatherName: qcFatherName.trim() || undefined,
      phone: qcPhone.trim(),
      whatsapp: qcPhone.trim(),
      cnic: qcCnic.trim() || '00000-0000000-0',
      address: qcAddress.trim() || qcSector.trim() || 'Showroom Walk-in',
      city: settings.city || 'Karachi',
      locationSector: qcSector.trim() || undefined,
      subArea: qcSubArea.trim() || undefined,
      openingBalance: 0,
      currentBalance: 0,
      creditLimit: 500000,
      customerType: 'Installment',
      createdAt: new Date().toISOString().split('T')[0],
    };
    saveCustomer(newCust);
    setCustomerId(newId);
    setCustomerFatherName(newCust.fatherName || '');
    if (qcSector.trim()) {
      setLocationSector(qcSector.trim());
    }
    if (qcSubArea.trim()) {
      setSubArea(qcSubArea.trim());
    }
    setQcName('');
    setQcFatherName('');
    setQcPhone('');
    setQcCnic('');
    setQcAddress('');
    setQcSector('');
    setQcSubArea('');
    setShowQuickCustomerModal(false);
    setModalError('');
  };

  const todayIso = new Date().toISOString().split('T')[0];

  const availableSubAreas = useMemo(() => {
    const set = new Set<string>();
    installments.forEach(a => {
      if (a.subArea?.trim()) set.add(a.subArea.trim());
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [installments]);

  const filteredAccounts = useMemo(() => {
    return installments.filter(a => {
      const matchStatus = statusFilter === 'All' || a.status === statusFilter;
      const matchSubArea =
        subAreaFilter === 'All' ||
        (a.subArea || '').trim().toLowerCase() === subAreaFilter.trim().toLowerCase();
      const unpaidMonths = getUnpaidOverdueMonthsCount(a, todayIso);
      const matchMonths = minOverdueMonths <= 0 || unpaidMonths >= minOverdueMonths;
      const q = searchQuery.toLowerCase().trim();
      const matchQuery =
        !q ||
        a.accountNumber.toLowerCase().includes(q) ||
        a.customerName.toLowerCase().includes(q) ||
        (a.customerFatherName || '').toLowerCase().includes(q) ||
        a.customerPhone.includes(q) ||
        a.customerCnic.includes(q) ||
        a.productName.toLowerCase().includes(q) ||
        (a.locationSector || '').toLowerCase().includes(q) ||
        (a.subArea || '').toLowerCase().includes(q) ||
        (a.slipNo || '').toLowerCase().includes(q) ||
        (a.guarantor1Name || '').toLowerCase().includes(q) ||
        (a.guarantor2Name || '').toLowerCase().includes(q);
      return matchStatus && matchSubArea && matchMonths && matchQuery;
    });
  }, [installments, statusFilter, subAreaFilter, minOverdueMonths, searchQuery, todayIso]);

  const totalFinancedPortfolio = useMemo(
    () => installments.reduce((sum, a) => sum + a.totalPayableWithDown, 0),
    [installments]
  );
  const totalRecovered = useMemo(
    () => installments.reduce((sum, a) => sum + a.totalReceived, 0),
    [installments]
  );
  const totalPendingRecovery = useMemo(
    () => installments.reduce((sum, a) => sum + a.remainingBalance, 0),
    [installments]
  );
  const overdueCount = useMemo(
    () => installments.filter(a => a.status === 'Overdue').length,
    [installments]
  );

  const handleCreateAccount = (e: React.FormEvent) => {
    e.preventDefault();
    setModalError('');
    const cust = customers.find(c => c.id === customerId);
    const prod = products.find(p => p.id === productId);
    const recOfficer = employees.find(emp => emp.id === recoveryOfficerId);

    if (!cust || !prod) {
      const msg = 'Please select or create a valid customer and product first.';
      setModalError(msg);
      setNotice({ type: 'error', text: msg });
      return;
    }

    const accountNo = (
      accountNumberInput.trim() || `INST-${new Date().getFullYear()}-${Date.now().toString().slice(-4)}`
    ).slice(0, 64);

    const scheduleItems: InstallmentScheduleItem[] = [];
    const safeMonths = Math.max(1, Math.min(60, Math.round(durationMonths || 12)));
    const monthlyPrincipal = Math.round(financedAmount / safeMonths);
    const monthlyMarkup = Math.round(markupAmount / safeMonths);

    for (let i = 1; i <= safeMonths; i++) {
      const due = new Date(startDate);
      due.setMonth(due.getMonth() + i);
      const dueStr = due.toISOString().split('T')[0];

      scheduleItems.push({
        installmentNumber: i,
        dueDate: dueStr,
        principalAmount: monthlyPrincipal,
        markupAmount: monthlyMarkup,
        totalDue: monthlyInstallment,
        paidAmount: 0,
        remainingAmount: monthlyInstallment,
        status: i === 1 ? 'Due' : 'Upcoming',
      });
    }

    try {
      createInstallmentAccount({
        accountNumber: accountNo,
        slipNo: slipNo.trim() || undefined,
        customerId: cust.id,
        customerName: cust.name,
        customerFatherName: customerFatherName.trim() || cust.fatherName || undefined,
        customerPhone: cust.phone,
        mobile2: mobile2.trim() || undefined,
        customerCnic: cust.cnic,
        customerAddress: cust.address,
        customerPhoto: customerPhoto || undefined,
        locationSector: locationSector.trim() || undefined,
        subArea: subArea.trim() || undefined,
        profession: profession.trim() || undefined,
        referenceName: referenceName.trim() || undefined,
        productId: prod.id,
        productName: prod.name,
        productModel: prod.modelNumber,
        productSerial: selectedSerial || undefined,
        salesInvoiceNo: `INV-${Date.now().toString().slice(-4)}`,
        cashPrice,
        installmentPrice: totalPayableWithDown,
        downPayment,
        financedAmount,
        markupPercentage: markupPercent,
        markupAmount,
        totalFinancedPayable,
        totalPayableWithDown,
        durationMonths: safeMonths,
        monthlyInstallment,
        startDate,
        firstDueDate: scheduleItems[0]?.dueDate || startDate,
        guarantor1Name: guarantor1Name.trim() || undefined,
        guarantor1FatherName: guarantor1FatherName.trim() || undefined,
        guarantor1Phone: guarantor1Phone.trim() || undefined,
        guarantor1Cnic: guarantor1Cnic.trim() || undefined,
        guarantor1Relation: guarantor1Rel.trim() || undefined,
        guarantor1Address: guarantor1Address.trim() || undefined,
        guarantor2Name: guarantor2Name.trim() || undefined,
        guarantor2FatherName: guarantor2FatherName.trim() || undefined,
        guarantor2Phone: guarantor2Phone.trim() || undefined,
        guarantor2Cnic: guarantor2Cnic.trim() || undefined,
        guarantor2Relation: guarantor2Rel.trim() || undefined,
        guarantor2Address: guarantor2Address.trim() || undefined,
        recoveryOfficerId: recOfficer?.id || 'EMP-04',
        recoveryOfficerName: recOfficer?.name || 'Shahid Mehmood',
        schedule: scheduleItems,
      });

      setShowNewModal(false);
      setCustomerPhoto('');
      setAccountNumberInput(`INST-${new Date().getFullYear()}-${Date.now().toString().slice(-4)}`);
      setNotice({
        type: 'success',
        text: `Installment Account #${accountNo} created with ${safeMonths}-month schedule.`,
      });
    } catch (err: any) {
      setModalError(err?.message || 'Unable to save installment plan.');
    }
  };

  const handlePaymentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAccount || paymentAmount <= 0) return;

    const result = receiveInstallmentPayment(
      selectedAccount.id,
      paymentAmount,
      paymentMethod,
      paymentRemarks
    );

    setLastReceiptNo(result.receiptNo);
    setSelectedAccount(result.updatedAccount);
    setPaymentAmount(0);
    setPaymentRemarks('');
  };

  const handleCloseEarlySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAccount) return;
    const res = closeInstallmentAccountEarly(
      selectedAccount.id,
      settlementAmount,
      settlementMethod,
      settlementNotes
    );
    setShowCloseModal(false);
    setSelectedAccount(null);
    setNotice({
      type: 'success',
      text: `Account #${res.updatedAccount.accountNumber} closed early (Receipt: ${res.receiptNo}). Remaining balance is now PKR 0.`,
    });
  };

  const handleEditPlanSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAccount) return;
    updateInstallmentAccountDetails(selectedAccount.id, {
      customerFatherName: editCustomerFatherName.trim() || undefined,
      customerPhoto: editCustomerPhoto || undefined,
      guarantor1Name: editGuarantorName.trim() || '',
      guarantor1FatherName: editGuarantorFatherName.trim() || '',
      guarantor1Phone: editGuarantorPhone.trim() || '',
      guarantor1Cnic: editGuarantorCnic.trim() || '',
      guarantor1Relation: editGuarantorRel.trim() || '',
      guarantor1Address: editGuarantorAddress.trim() || '',
      guarantor2Name: editGuarantor2Name.trim() || '',
      guarantor2FatherName: editGuarantor2FatherName.trim() || '',
      guarantor2Phone: editGuarantor2Phone.trim() || '',
      guarantor2Cnic: editGuarantor2Cnic.trim() || '',
      guarantor2Relation: editGuarantor2Rel.trim() || '',
      guarantor2Address: editGuarantor2Address.trim() || '',
      locationSector: editLocationSector.trim() || undefined,
      subArea: editSubArea.trim() || undefined,
      mobile2: editMobile2.trim() || undefined,
      profession: editProfession.trim() || undefined,
      referenceName: editReferenceName.trim() || undefined,
      recoveryOfficerName: editOfficerName,
      notes: editNotes,
    });
    setShowEditModal(false);
    setSelectedAccount(null);
    setNotice({
      type: 'success',
      text: `Updated guarantor, area/sub-area & recovery details for #${selectedAccount.accountNumber}.`,
    });
  };

  const handleRescheduleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAccount) return;
    try {
      const updated = rescheduleInstallmentPlan(
        selectedAccount.id,
        rescheduleTenure,
        rescheduleStartDate,
        rescheduleReason.trim() || 'Customer payment plan rescheduling'
      );
      setShowRescheduleModal(false);
      setSelectedAccount(null);
      setRescheduleReason('');
      setNotice({
        type: 'success',
        text: `Plan #${updated.accountNumber} rescheduled cleanly to ₨ ${updated.monthlyInstallment.toLocaleString()}/month.`,
      });
    } catch (err: any) {
      setNotice({ type: 'error', text: err?.message || 'Could not reschedule plan.' });
      setShowRescheduleModal(false);
    }
  };

  const handleSaveCommitmentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAccount) return;
    const saved = saveInstallmentCommitment({
      installmentAccountId: selectedAccount.id,
      accountNumber: selectedAccount.accountNumber,
      customerId: selectedAccount.customerId,
      customerName: selectedAccount.customerName,
      customerPhone: selectedAccount.customerPhone,
      commitmentDate: commitDate,
      promisedAmount: commitAmount,
      officerName: selectedAccount.recoveryOfficerName,
      status: 'Pending',
      remarks: commitNotes.trim() || undefined,
    });
    setShowCommitmentModal(false);
    setSelectedAccount(null);
    setCommitNotes('');
    setNotice({
      type: 'success',
      text: `Payment commitment (₨ ${saved.promisedAmount.toLocaleString()} on ${saved.commitmentDate}) logged.`,
    });
  };

  const openSmsForAccount = (acc: InstallmentAccount) => {
    setSmsError('');
    setSmsRecipients([{ name: acc.customerName, phone: acc.customerPhone }]);
    setSmsMessage(
      `Dear ${acc.customerName}, reminder for your Al-Madina Electronics A/C ${acc.accountNumber}: monthly installment PKR ${acc.monthlyInstallment.toLocaleString()} is due. Remaining balance: PKR ${acc.remainingBalance.toLocaleString()}.`
    );
    setShowSmsModal(true);
  };

  const openBulkOverdueSms = () => {
    setSmsError('');
    const targets = installments
      .filter(a => (a.status === 'Overdue' || a.status === 'Active') && a.remainingBalance > 0 && a.customerPhone)
      .slice(0, 50)
      .map(a => ({ name: a.customerName, phone: a.customerPhone }));
    setSmsRecipients(targets);
    setSmsMessage(
      `Dear Customer, kindly clear your due monthly installment at Al-Madina Electronics & Appliances at your earliest convenience. Thank you.`
    );
    setShowSmsModal(true);
  };

  const handleSendSmsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (smsRecipients.length === 0 || !smsMessage.trim()) return;
    setSmsError('');
    setSmsSending(true);
    try {
      const res = await authorizedApiFetch('/api/notifications/sms', {
        method: 'POST',
        body: JSON.stringify({
          recipients: smsRecipients,
          message: smsMessage.trim(),
          campaignType: 'InstallmentReminder',
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.error || `SMS dispatch failed (HTTP ${res.status}).`);
      }
      setShowSmsModal(false);
      setNotice({
        type: 'success',
        text: `SMS reminders dispatched to ${data.sentCount}/${smsRecipients.length} recipient(s).`,
      });
    } catch (err: any) {
      setSmsError(err?.message || 'Unable to dispatch SMS reminders.');
    } finally {
      setSmsSending(false);
    }
  };

  const dueScheduleRows = useMemo(() => {
    const todayStr = new Date().toISOString().split('T')[0];
    const weekLater = new Date();
    weekLater.setDate(weekLater.getDate() + 7);
    const weekStr = weekLater.toISOString().split('T')[0];

    const rows: {
      account: InstallmentAccount;
      item: InstallmentScheduleItem;
      isOverdue: boolean;
      isToday: boolean;
      isWeek: boolean;
    }[] = [];

    for (const acc of installments) {
      if (acc.status === 'Completed' || acc.status === 'Closed Early') continue;
      for (const item of acc.schedule) {
        if (item.status === 'Paid' || item.remainingAmount <= 0) continue;
        const isOverdue = item.status === 'Overdue' || item.dueDate < todayStr;
        const isToday = item.dueDate === todayStr;
        const isWeek = item.dueDate >= todayStr && item.dueDate <= weekStr;
        if (
          dueFilter === 'all' ||
          (dueFilter === 'overdue' && isOverdue) ||
          (dueFilter === 'today' && isToday) ||
          (dueFilter === 'week' && isWeek)
        ) {
          rows.push({ account: acc, item, isOverdue, isToday, isWeek });
        }
      }
    }
    return rows.sort((a, b) => a.item.dueDate.localeCompare(b.item.dueDate));
  }, [installments, dueFilter]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-black text-slate-900 tracking-tight">
            Installments & Recovery Portfolio
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Financing plans, rescheduling, payment commitments, dual guarantors & SMS reminders
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setViewMode('accounts')}
            className={`flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition whitespace-nowrap shrink-0 ${
              viewMode === 'accounts'
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            <span>Accounts ({installments.length})</span>
          </button>

          <button
            onClick={() => setViewMode('dueSchedule')}
            className={`flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition whitespace-nowrap shrink-0 ${
              viewMode === 'dueSchedule'
                ? 'bg-indigo-600 text-white border-indigo-600'
                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            <Clock className="h-3.5 w-3.5" />
            <span>Due Schedule</span>
          </button>

          <button
            onClick={() => setViewMode('commitments')}
            className={`flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition whitespace-nowrap shrink-0 ${
              viewMode === 'commitments'
                ? 'bg-amber-600 text-white border-amber-600'
                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            <Handshake className="h-3.5 w-3.5" />
            <span>Commitments ({commitments.length})</span>
          </button>

          {can('installments', 'EDIT') && (
            <button
              onClick={openBulkOverdueSms}
              className="flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 px-3 py-2 text-xs font-bold text-emerald-800 transition whitespace-nowrap shrink-0"
            >
              <MessageSquare className="h-3.5 w-3.5" />
              <span>Bulk SMS Reminder</span>
            </button>
          )}

          <button
            onClick={() => {
              setModalError('');
              setAccountNumberInput(`INST-${new Date().getFullYear()}-${Date.now().toString().slice(-4)}`);
              setShowNewModal(true);
            }}
            className="flex items-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 px-4 py-2 text-xs font-bold text-white shadow-sm transition whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" />
            <span>New Installment Plan</span>
          </button>
        </div>
      </div>

      {notice && (
        <div
          className={`p-3 rounded-xl border text-xs flex items-center justify-between ${
            notice.type === 'error'
              ? 'bg-rose-50 border-rose-200 text-rose-900'
              : 'bg-emerald-50 border-emerald-200 text-emerald-900'
          }`}
        >
          <div className="flex items-center gap-2">
            {notice.type === 'error' ? (
              <AlertCircle className="h-4 w-4 text-rose-600" />
            ) : (
              <CheckCircle className="h-4 w-4 text-emerald-600" />
            )}
            <span>{notice.text}</span>
          </div>
          <button onClick={() => setNotice(null)} className="text-slate-400 hover:text-slate-700">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs">
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Total Financed</span>
          <p className="text-2xl font-black text-slate-900 font-mono mt-1">
            ₨ {(totalFinancedPortfolio / 1000).toFixed(0)}k
          </p>
          <p className="text-xs text-slate-400 mt-0.5">{installments.length} Accounts</p>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs">
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Total Recovered</span>
          <p className="text-2xl font-black text-emerald-700 font-mono mt-1">
            ₨ {(totalRecovered / 1000).toFixed(0)}k
          </p>
          <p className="text-xs text-emerald-600 mt-0.5 font-medium">
            {((totalRecovered / (totalFinancedPortfolio || 1)) * 100).toFixed(1)}% recovery rate
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs">
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Pending Dues</span>
          <p className="text-2xl font-black text-slate-900 font-mono mt-1">
            ₨ {(totalPendingRecovery / 1000).toFixed(0)}k
          </p>
          <p className="text-xs text-slate-400 mt-0.5">Scheduled monthly recovery</p>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs">
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Overdue Accounts</span>
          <p className={`text-2xl font-black font-mono mt-1 ${overdueCount > 0 ? 'text-rose-600' : 'text-slate-900'}`}>
            {overdueCount}
          </p>
          <p className="text-xs text-rose-700 mt-0.5 font-medium">Require field follow-up</p>
        </div>
      </div>

      {viewMode === 'commitments' ? (
        <div className="rounded-2xl bg-white border border-slate-200 shadow-2xs overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Customer Payment Commitments Register</h3>
              <p className="text-xs text-slate-500">Track promised recovery dates and mark kept or broken promises</p>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 font-bold uppercase text-[10px] border-b border-slate-200">
                <tr>
                  <th className="p-3.5">Promise Date</th>
                  <th className="p-3.5">Account #</th>
                  <th className="p-3.5">Customer</th>
                  <th className="p-3.5">Officer</th>
                  <th className="p-3.5 text-right">Promised Amount</th>
                  <th className="p-3.5 text-center">Status</th>
                  <th className="p-3.5 text-right">Update</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {commitments.map((c: InstallmentCommitment) => (
                  <tr key={c.id} className="hover:bg-slate-50/70">
                    <td className="p-3.5 font-mono font-bold text-slate-800">{c.commitmentDate}</td>
                    <td className="p-3.5 font-mono font-bold text-blue-700">{c.accountNumber}</td>
                    <td className="p-3.5">
                      <p className="font-bold text-slate-900">{c.customerName}</p>
                      <p className="text-[11px] text-slate-500">{c.customerPhone}</p>
                    </td>
                    <td className="p-3.5 text-slate-600">{c.officerName}</td>
                    <td className="p-3.5 text-right font-mono font-bold text-slate-900">
                      ₨ {c.promisedAmount.toLocaleString()}
                    </td>
                    <td className="p-3.5 text-center">
                      <Badge
                        variant={c.status === 'Fulfilled' ? 'success' : c.status === 'Broken' ? 'danger' : 'warning'}
                        size="sm"
                      >
                        {c.status}
                      </Badge>
                    </td>
                    <td className="p-3.5 text-right space-x-1.5">
                      <button
                        onClick={() => updateCommitmentStatus(c.id, 'Fulfilled')}
                        className="px-2 py-1 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-semibold"
                      >
                        Fulfilled
                      </button>
                      <button
                        onClick={() => updateCommitmentStatus(c.id, 'Broken')}
                        className="px-2 py-1 rounded bg-rose-50 text-rose-700 border border-rose-200 text-[11px] font-semibold"
                      >
                        Broken
                      </button>
                    </td>
                  </tr>
                ))}
                {commitments.length === 0 && (
                  <tr>
                    <td colSpan={7} className="p-8 text-center text-slate-400">
                      No payment commitments logged yet. Click &ldquo;Commit&rdquo; on any active account row.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : viewMode === 'dueSchedule' ? (
        <div className="space-y-4">
          <div className="rounded-2xl bg-white p-4 border border-slate-200 shadow-2xs flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2 text-xs font-bold">
              {[
                { id: 'all', label: 'All Pending Dues' },
                { id: 'overdue', label: 'Overdue' },
                { id: 'today', label: 'Due Today' },
                { id: 'week', label: 'Due Next 7 Days' },
              ].map(f => (
                <button
                  key={f.id}
                  onClick={() => setDueFilter(f.id as any)}
                  className={`px-3 py-1.5 rounded-xl ${
                    dueFilter === f.id ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
            <span className="text-xs text-slate-500 font-semibold">
              {dueScheduleRows.length} Upcoming / Due Installments
            </span>
          </div>

          <div className="rounded-2xl bg-white border border-slate-200 shadow-2xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 font-bold uppercase text-[10px] border-b border-slate-200">
                  <tr>
                    <th className="p-3.5">Due Date</th>
                    <th className="p-3.5">Account #</th>
                    <th className="p-3.5">Customer & Phone</th>
                    <th className="p-3.5">Inst #</th>
                    <th className="p-3.5">Officer</th>
                    <th className="p-3.5 text-right">Remaining Due</th>
                    <th className="p-3.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {dueScheduleRows.map(({ account, item, isOverdue }) => (
                    <tr key={`${account.id}-${item.installmentNumber}`} className="hover:bg-slate-50/70">
                      <td className={`p-3.5 font-mono font-bold ${isOverdue ? 'text-rose-600' : 'text-slate-800'}`}>
                        {item.dueDate}{' '}
                        {isOverdue && (
                          <span className="ml-1 text-[10px] bg-rose-100 text-rose-800 px-1.5 py-0.5 rounded">
                            OVERDUE
                          </span>
                        )}
                      </td>
                      <td className="p-3.5 font-mono font-bold text-blue-700">{account.accountNumber}</td>
                      <td className="p-3.5">
                        <p className="font-bold text-slate-900">{account.customerName}</p>
                        <p className="text-[11px] text-slate-500">{account.customerPhone}</p>
                      </td>
                      <td className="p-3.5 font-mono">#{item.installmentNumber}</td>
                      <td className="p-3.5 text-slate-600">{account.recoveryOfficerName}</td>
                      <td className="p-3.5 text-right font-mono tabular-nums font-bold text-rose-700">
                        ₨ {item.remainingAmount.toLocaleString()}
                      </td>
                      <td className="p-3.5 text-right">
                        <button
                          onClick={() => {
                            setSelectedAccount(account);
                            setPaymentAmount(item.remainingAmount);
                            setShowPaymentModal(true);
                          }}
                          className="px-3 py-1 rounded-lg bg-emerald-600 text-white font-bold text-[11px] hover:bg-emerald-700"
                        >
                          Collect Now
                        </button>
                      </td>
                    </tr>
                  ))}
                  {dueScheduleRows.length === 0 && (
                    <tr>
                      <td colSpan={7} className="p-8 text-center text-slate-400">
                        No installments match this due-date filter.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : (
        <>
          {/* Filter Tabs, Unpaid N-Months Filter & Search */}
          <div className="rounded-2xl bg-white p-4 border border-slate-200 shadow-2xs space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-1.5 overflow-x-auto text-xs font-semibold text-slate-600">
                {(['All', 'Active', 'Overdue', 'Completed', 'Closed Early'] as const).map(tab => (
                  <button
                    key={tab}
                    onClick={() => setStatusFilter(tab)}
                    className={`px-3 py-1.5 rounded-xl transition whitespace-nowrap shrink-0 ${
                      statusFilter === tab ? 'bg-blue-600 text-white shadow-2xs' : 'bg-slate-100 hover:bg-slate-200'
                    }`}
                  >
                    {tab} ({tab === 'All' ? installments.length : installments.filter(a => a.status === tab).length})
                  </button>
                ))}
              </div>

              <div className="relative flex-1 sm:max-w-xs">
                <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  placeholder="Search account #, slip, sector, block (4B), CNIC..."
                  className="w-full rounded-xl border border-slate-200 pl-10 pr-3.5 py-1.5 text-xs focus:outline-none focus:border-blue-600"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 text-[11px]">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-bold text-slate-500 uppercase tracking-wider mr-1">
                  Unpaid / Defaulter Filter:
                </span>
                {[0, 1, 2, 3, 4, 6, 8].map(m => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMinOverdueMonths(m)}
                    className={`px-2.5 py-1 rounded-lg font-bold transition ${
                      minOverdueMonths === m
                        ? m === 0
                          ? 'bg-slate-800 text-white'
                          : 'bg-rose-600 text-white shadow-2xs'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {m === 0 ? 'All Months' : `${m}+ Mo${m > 1 ? 's' : ''}`}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1.5">
                  <label className="text-slate-500 font-semibold">Block / Sub-Area:</label>
                  <select
                    value={subAreaFilter}
                    onChange={e => setSubAreaFilter(e.target.value)}
                    className="rounded-lg border border-slate-200 bg-white px-2 py-1 font-bold text-slate-800"
                  >
                    <option value="All">All Blocks</option>
                    {availableSubAreas.map(sa => (
                      <option key={sa} value={sa}>
                        {sa}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex items-center gap-1.5">
                  <label className="text-slate-500 font-semibold">Custom Min Unpaid Mos:</label>
                  <input
                    type="number"
                    min={0}
                    max={60}
                    value={minOverdueMonths || ''}
                    placeholder="0"
                    onChange={e => setMinOverdueMonths(Math.max(0, Number(e.target.value) || 0))}
                    className="w-16 rounded-lg border border-slate-200 px-2 py-1 font-mono font-bold text-slate-800"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => exportInstallmentsToExcel(filteredAccounts)}
                  className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 px-2.5 py-1 font-bold text-emerald-800 transition"
                >
                  <FileSpreadsheet className="h-3.5 w-3.5" />
                  <span>Export Filtered ({filteredAccounts.length})</span>
                </button>
              </div>
            </div>
          </div>

          {/* Installment Accounts Table */}
          <div className="rounded-2xl bg-white border border-slate-200 shadow-2xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50/80 border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider text-[10px]">
                  <tr>
                    <th className="py-3 px-4">Account # / Slip</th>
                    <th className="py-3 px-4">Customer, Area & Sub-Area</th>
                    <th className="py-3 px-4">Product & Guarantors</th>
                    <th className="py-3 px-4 text-right">Monthly Due</th>
                    <th className="py-3 px-4 text-right">Received</th>
                    <th className="py-3 px-4 text-right">Balance</th>
                    <th className="py-3 px-4 text-center">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredAccounts.map(a => {
                    const unpaidMos = getUnpaidOverdueMonthsCount(a, todayIso);
                    return (
                    <tr key={a.id} className="hover:bg-slate-50/60 transition">
                      <td className="py-3.5 px-4 font-mono font-bold text-blue-700">
                        <div>{a.accountNumber}</div>
                        {a.slipNo && <div className="text-[10px] text-slate-400">Slip: {a.slipNo}</div>}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2">
                          {a.customerPhoto && (
                            <img
                              src={a.customerPhoto}
                              alt={a.customerName}
                              className="h-8 w-8 rounded-lg object-cover border border-slate-200 shrink-0"
                            />
                          )}
                          <div>
                            <p className="font-bold text-slate-900">
                              {a.customerName}
                              {a.customerFatherName ? (
                                <span className="font-normal text-slate-500"> s/o {a.customerFatherName}</span>
                              ) : null}
                            </p>
                            <p className="text-[11px] text-slate-400">
                              {a.customerPhone}
                              {(a.locationSector || a.subArea)
                                ? ` • ${[a.locationSector, a.subArea].filter(Boolean).join(' / ')}`
                                : ` • ${a.customerCnic}`}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="font-semibold text-slate-800">{a.productName}</p>
                        <p className="text-[11px] text-slate-400 font-mono">
                          {a.guarantor1Name ? `G1: ${a.guarantor1Name}` : 'G1: —'}
                          {a.guarantor2Name ? ` • G2: ${a.guarantor2Name}` : ''}
                        </p>
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums font-bold text-slate-900">
                        ₨ {a.monthlyInstallment.toLocaleString()}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-emerald-700 font-semibold">
                        ₨ {a.totalReceived.toLocaleString()}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums font-bold text-rose-700">
                        ₨ {a.remainingBalance.toLocaleString()}
                      </td>
                      <td className="py-3.5 px-4 text-center space-y-1">
                        <Badge
                          variant={a.status === 'Completed' ? 'success' : a.status === 'Overdue' ? 'danger' : 'info'}
                          size="sm"
                        >
                          {a.status}
                        </Badge>
                        {unpaidMos > 0 && (
                          <div
                            className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md inline-block ${
                              unpaidMos >= 2
                                ? 'bg-rose-100 text-rose-800'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {unpaidMos} Mo{unpaidMos > 1 ? 's' : ''} Unpaid
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1 flex-wrap">
                          {a.remainingBalance > 0 && (
                            <>
                              <button
                                onClick={() => {
                                  setSelectedAccount(a);
                                  setPaymentAmount(a.monthlyInstallment);
                                  setShowPaymentModal(true);
                                }}
                                className="px-2 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px]"
                              >
                                Receive
                              </button>
                              <button
                                onClick={() => {
                                  setSelectedAccount(a);
                                  setRescheduleTenure(6);
                                  setRescheduleStartDate(new Date().toISOString().split('T')[0]);
                                  setRescheduleReason('');
                                  setShowRescheduleModal(true);
                                }}
                                className="p-1 rounded-lg border border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100"
                                title="Reschedule Plan"
                              >
                                <CalendarClock className="h-3.5 w-3.5" />
                              </button>
                              <button
                                onClick={() => {
                                  setSelectedAccount(a);
                                  setCommitAmount(a.monthlyInstallment);
                                  setCommitDate(new Date().toISOString().split('T')[0]);
                                  setCommitNotes('');
                                  setShowCommitmentModal(true);
                                }}
                                className="p-1 rounded-lg border border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100"
                                title="Log Payment Commitment"
                              >
                                <Handshake className="h-3.5 w-3.5" />
                              </button>
                              <button
                                onClick={() => {
                                  setSelectedAccount(a);
                                  setSettlementAmount(a.remainingBalance);
                                  setSettlementNotes('');
                                  setShowCloseModal(true);
                                }}
                                className="px-2 py-1 rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 font-semibold text-[11px]"
                              >
                                Close Early
                              </button>
                            </>
                          )}
                          {can('installments', 'EDIT') && (
                            <button
                              onClick={() => openSmsForAccount(a)}
                              className="p-1 rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                              title="Send SMS Reminder"
                            >
                              <MessageSquare className="h-3.5 w-3.5" />
                            </button>
                          )}
                          <button
                            onClick={() => {
                              setSelectedAccount(a);
                              setEditCustomerFatherName(a.customerFatherName || '');
                              setEditCustomerPhoto(a.customerPhoto || '');
                              setEditGuarantorName(a.guarantor1Name || '');
                              setEditGuarantorFatherName(a.guarantor1FatherName || '');
                              setEditGuarantorPhone(a.guarantor1Phone || '');
                              setEditGuarantorCnic(a.guarantor1Cnic || '');
                              setEditGuarantorRel(a.guarantor1Relation || '');
                              setEditGuarantorAddress(a.guarantor1Address || '');
                              setEditGuarantor2Name(a.guarantor2Name || '');
                              setEditGuarantor2FatherName(a.guarantor2FatherName || '');
                              setEditGuarantor2Phone(a.guarantor2Phone || '');
                              setEditGuarantor2Cnic(a.guarantor2Cnic || '');
                              setEditGuarantor2Rel(a.guarantor2Relation || '');
                              setEditGuarantor2Address(a.guarantor2Address || '');
                              setEditLocationSector(a.locationSector || '');
                              setEditSubArea(a.subArea || '');
                              setEditMobile2(a.mobile2 || '');
                              setEditProfession(a.profession || '');
                              setEditReferenceName(a.referenceName || '');
                              setEditOfficerName(a.recoveryOfficerName || '');
                              setEditNotes(a.notes || '');
                              setShowEditModal(true);
                            }}
                            className="p-1 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-700"
                            title="Edit Guarantors & Customer Profile"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            onClick={() => setSelectedAccount(a)}
                            className="px-2 py-1 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-700 font-medium text-[11px]"
                          >
                            Schedule
                          </button>
                        </div>
                      </td>
                    </tr>
                    );
                  })}
                  {filteredAccounts.length === 0 && (
                    <tr>
                      <td colSpan={8} className="p-8 text-center text-slate-400">
                        No installment accounts match the current status, unpaid-months, or area filter.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* New Installment Plan Modal */}
      {showNewModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="w-full max-w-4xl rounded-2xl bg-white p-6 shadow-2xl space-y-4 max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-base font-bold text-slate-900">New Electronics / Bike Installment Plan</h3>
                <p className="text-xs text-slate-400">Custom Account #, Sub-Area, Photo Form & Dual Optional Guarantors (Zamin)</p>
              </div>
              <button onClick={() => setShowNewModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="h-5 w-5" />
              </button>
            </div>

            {modalError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 text-xs flex items-center justify-between">
                <div className="flex items-center gap-2 font-semibold">
                  <AlertCircle className="h-4 w-4 text-rose-600 shrink-0" />
                  <span>{modalError}</span>
                </div>
                <button onClick={() => setModalError('')} className="text-rose-500 hover:text-rose-700">
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}

            <form onSubmit={handleCreateAccount} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Account # (Editable)</label>
                  <input
                    type="text"
                    value={accountNumberInput}
                    onChange={e => setAccountNumberInput(e.target.value)}
                    placeholder="e.g. 4B-102 or INST-2026-001"
                    className="w-full rounded-xl border border-slate-200 bg-white p-2.5 font-mono font-bold text-blue-700"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-slate-700 font-semibold">Customer Profile *</label>
                    <button
                      type="button"
                      onClick={() => setShowQuickCustomerModal(true)}
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-600 hover:text-blue-700"
                    >
                      <UserPlus className="h-3 w-3" />
                      <span>+ Quick Customer</span>
                    </button>
                  </div>
                  <select
                    value={customerId}
                    onChange={e => handleCustomerChange(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white p-2.5"
                  >
                    <option value="">{customers.length === 0 ? 'No customers found' : 'Select Customer...'}</option>
                    {customers.map(c => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.phone})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Financed Appliance / Vehicle *</label>
                  <select
                    value={productId}
                    onChange={e => handleProductChange(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white p-2.5"
                  >
                    <option value="">{products.length === 0 ? 'No products found' : 'Select Product...'}</option>
                    {products.map(p => (
                      <option key={p.id} value={p.id}>
                        {p.brand} - {p.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Recovery Officer</label>
                  <select
                    value={recoveryOfficerId}
                    onChange={e => setRecoveryOfficerId(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white p-2.5"
                  >
                    <option value="">{employees.length === 0 ? 'No officers found' : 'Select Officer...'}</option>
                    {employees.map(emp => (
                      <option key={emp.id} value={emp.id}>
                        {emp.name} ({emp.designation})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {selectedCustomerObj && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-200 items-center">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase mb-0.5">
                      Customer Father Name (Waldiyat)
                    </label>
                    <input
                      type="text"
                      value={customerFatherName}
                      onChange={e => setCustomerFatherName(e.target.value)}
                      placeholder="S/O / Father Name"
                      className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                    />
                  </div>
                  <div className="text-[11px] text-slate-600">
                    <span className="font-bold text-slate-700">CNIC:</span> {selectedCustomerObj.cnic || '—'}
                    <br />
                    <span className="font-bold text-slate-700">Address:</span> {selectedCustomerObj.address || '—'}
                  </div>
                  <div className="flex items-center justify-end gap-2">
                    {customerPhoto ? (
                      <div className="flex items-center gap-2">
                        <img
                          src={customerPhoto}
                          alt="Customer Form"
                          className="h-11 w-11 rounded-lg object-cover border border-slate-300"
                        />
                        <button
                          type="button"
                          onClick={() => setCustomerPhoto('')}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-rose-50 text-rose-700 border border-rose-200 text-[11px] font-semibold"
                        >
                          <Trash2 className="h-3 w-3" />
                          <span>Remove</span>
                        </button>
                      </div>
                    ) : (
                      <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-dashed border-blue-300 bg-blue-50/70 text-blue-700 font-bold cursor-pointer hover:bg-blue-100/70">
                        <Camera className="h-3.5 w-3.5" />
                        <span>Upload Customer / Form Photo</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={e => handlePhotoFileSelect(e, setCustomerPhoto)}
                          className="hidden"
                        />
                      </label>
                    )}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 sm:grid-cols-6 gap-2">
                <input
                  type="text"
                  placeholder="Slip / File #"
                  value={slipNo}
                  onChange={e => setSlipNo(e.target.value)}
                  className="rounded-xl border border-slate-200 p-2 font-mono"
                />
                <input
                  type="text"
                  placeholder="Area / Sector"
                  value={locationSector}
                  onChange={e => setLocationSector(e.target.value)}
                  className="rounded-xl border border-slate-200 p-2"
                />
                <input
                  type="text"
                  placeholder="Sub-Area / Block (4B, 4A)"
                  value={subArea}
                  onChange={e => setSubArea(e.target.value)}
                  className="rounded-xl border border-slate-200 p-2"
                />
                <input
                  type="text"
                  placeholder="Alternate Mobile"
                  value={mobile2}
                  onChange={e => setMobile2(e.target.value)}
                  className="rounded-xl border border-slate-200 p-2"
                />
                <input
                  type="text"
                  placeholder="Profession / Job"
                  value={profession}
                  onChange={e => setProfession(e.target.value)}
                  className="rounded-xl border border-slate-200 p-2"
                />
                <input
                  type="text"
                  placeholder="Reference Name"
                  value={referenceName}
                  onChange={e => setReferenceName(e.target.value)}
                  className="rounded-xl border border-slate-200 p-2"
                />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200 font-mono">
                <div>
                  <label className="block text-[10px] font-sans text-slate-500 font-bold uppercase mb-1">
                    Installment Price (₨)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={cashPrice}
                    onChange={e => setCashPrice(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-200 bg-white p-2 text-xs font-bold"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-sans text-slate-500 font-bold uppercase mb-1">
                    Down Payment (Advance)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={downPayment}
                    onChange={e => setDownPayment(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-200 bg-white p-2 text-xs font-bold text-emerald-800"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-sans text-slate-500 font-bold uppercase mb-1">Markup (%)</label>
                  <input
                    type="number"
                    min={0}
                    value={markupPercent}
                    onChange={e => setMarkupPercent(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-200 bg-white p-2 text-xs font-bold"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-sans text-slate-500 font-bold uppercase mb-1">Duration (Months)</label>
                  <select
                    value={durationMonths}
                    onChange={e => setDurationMonths(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-200 bg-white p-2 text-xs font-bold font-sans"
                  >
                    <option value={3}>3 Months</option>
                    <option value={6}>6 Months</option>
                    <option value={10}>10 Months</option>
                    <option value={12}>12 Months</option>
                    <option value={18}>18 Months</option>
                    <option value={24}>24 Months</option>
                    <option value={36}>36 Months</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-sans text-slate-500 font-bold uppercase mb-1">Start Date</label>
                  <input
                    type="date"
                    value={startDate}
                    onChange={e => setStartDate(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-white p-2 text-xs font-sans"
                  />
                </div>
              </div>

              <div className="p-4 rounded-xl bg-blue-50 border border-blue-200 flex flex-col sm:flex-row items-center justify-between gap-3 text-blue-900">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-blue-600 block">
                    Monthly Installment (Qist)
                  </span>
                  <span className="text-xl font-black font-mono">₨ {monthlyInstallment.toLocaleString()} / Month</span>
                </div>
                <div className="text-right text-xs font-mono space-y-0.5">
                  <p>Financed Principal: ₨ {financedAmount.toLocaleString()}</p>
                  <p>Markup Profit: ₨ {markupAmount.toLocaleString()} ({markupPercent}%)</p>
                  <p className="font-bold text-slate-900 font-sans">
                    Total Installment Price (with Advance): ₨ {totalPayableWithDown.toLocaleString()}
                  </p>
                </div>
              </div>

              <div className="border border-slate-200 rounded-xl p-3.5 space-y-3">
                <div>
                  <span className="text-xs font-bold text-slate-800 uppercase tracking-wider block mb-2">
                    1st Guarantor / Zamin (Optional)
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <input
                      type="text"
                      placeholder="1st Guarantor Full Name"
                      value={guarantor1Name}
                      onChange={e => setGuarantor1Name(e.target.value)}
                      className="rounded-lg border border-slate-200 p-2 text-xs"
                    />
                    <input
                      type="text"
                      placeholder="Father Name (Waldiyat)"
                      value={guarantor1FatherName}
                      onChange={e => setGuarantor1FatherName(e.target.value)}
                      className="rounded-lg border border-slate-200 p-2 text-xs"
                    />
                    <input
                      type="text"
                      placeholder="Phone"
                      value={guarantor1Phone}
                      onChange={e => setGuarantor1Phone(e.target.value)}
                      className="rounded-lg border border-slate-200 p-2 text-xs"
                    />
                    <input
                      type="text"
                      placeholder="CNIC"
                      value={guarantor1Cnic}
                      onChange={e => setGuarantor1Cnic(e.target.value)}
                      className="rounded-lg border border-slate-200 p-2 text-xs"
                    />
                    <input
                      type="text"
                      placeholder="Relation"
                      value={guarantor1Rel}
                      onChange={e => setGuarantor1Rel(e.target.value)}
                      className="rounded-lg border border-slate-200 p-2 text-xs"
                    />
                    <input
                      type="text"
                      placeholder="Address (Pata)"
                      value={guarantor1Address}
                      onChange={e => setGuarantor1Address(e.target.value)}
                      className="rounded-lg border border-slate-200 p-2 text-xs"
                    />
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-100">
                  <span className="text-xs font-bold text-slate-700 uppercase tracking-wider block mb-2">
                    2nd Guarantor / Zamin (Optional)
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <input
                      type="text"
                      placeholder="2nd Guarantor Full Name"
                      value={guarantor2Name}
                      onChange={e => setGuarantor2Name(e.target.value)}
                      className="rounded-lg border border-slate-200 p-2 text-xs"
                    />
                    <input
                      type="text"
                      placeholder="2nd Guarantor Father Name (Waldiyat)"
                      value={guarantor2FatherName}
                      onChange={e => setGuarantor2FatherName(e.target.value)}
                      className="rounded-lg border border-slate-200 p-2 text-xs"
                    />
                    <input
                      type="text"
                      placeholder="2nd Guarantor Phone"
                      value={guarantor2Phone}
                      onChange={e => setGuarantor2Phone(e.target.value)}
                      className="rounded-lg border border-slate-200 p-2 text-xs"
                    />
                    <input
                      type="text"
                      placeholder="2nd Guarantor CNIC"
                      value={guarantor2Cnic}
                      onChange={e => setGuarantor2Cnic(e.target.value)}
                      className="rounded-lg border border-slate-200 p-2 text-xs"
                    />
                    <input
                      type="text"
                      placeholder="Relation"
                      value={guarantor2Rel}
                      onChange={e => setGuarantor2Rel(e.target.value)}
                      className="rounded-lg border border-slate-200 p-2 text-xs"
                    />
                    <input
                      type="text"
                      placeholder="2nd Guarantor Address (Pata)"
                      value={guarantor2Address}
                      onChange={e => setGuarantor2Address(e.target.value)}
                      className="rounded-lg border border-slate-200 p-2 text-xs"
                    />
                  </div>
                </div>
              </div>

              <div className="flex gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowNewModal(false)}
                  className="flex-1 rounded-xl border border-slate-200 py-2.5 font-medium text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button type="submit" className="flex-1 rounded-xl bg-blue-600 py-2.5 font-bold text-white hover:bg-blue-700">
                  Confirm & Generate Schedule
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Quick Inline Customer Modal inside Installments */}
      {showQuickCustomerModal && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <h3 className="text-sm font-bold text-slate-900">Quick Register Customer</h3>
              <button onClick={() => setShowQuickCustomerModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleQuickCreateCustomer} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={qcName}
                  onChange={e => setQcName(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 p-2.5"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Father Name (Waldiyat)</label>
                <input
                  type="text"
                  value={qcFatherName}
                  onChange={e => setQcFatherName(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 p-2.5"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Phone *</label>
                  <input
                    type="text"
                    required
                    value={qcPhone}
                    onChange={e => setQcPhone(e.target.value)}
                    placeholder="03XX-XXXXXXX"
                    className="w-full rounded-xl border border-slate-200 p-2.5"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">CNIC</label>
                  <input
                    type="text"
                    value={qcCnic}
                    onChange={e => setQcCnic(e.target.value)}
                    placeholder="XXXXX-XXXXXXX-X"
                    className="w-full rounded-xl border border-slate-200 p-2.5"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Area / Sector</label>
                  <input
                    type="text"
                    value={qcSector}
                    onChange={e => setQcSector(e.target.value)}
                    placeholder="e.g. Surjani Town"
                    className="w-full rounded-xl border border-slate-200 p-2.5"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Sub-Area / Block</label>
                  <input
                    type="text"
                    value={qcSubArea}
                    onChange={e => setQcSubArea(e.target.value)}
                    placeholder="e.g. 4B, 4A, 4D"
                    className="w-full rounded-xl border border-slate-200 p-2.5"
                  />
                </div>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Address</label>
                <input
                  type="text"
                  value={qcAddress}
                  onChange={e => setQcAddress(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 p-2.5"
                />
              </div>
              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowQuickCustomerModal(false)}
                  className="flex-1 rounded-xl border border-slate-200 py-2 font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button type="submit" className="flex-1 rounded-xl bg-blue-600 hover:bg-blue-700 py-2 font-bold text-white">
                  Save & Select
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Receive Payment Modal */}
      {showPaymentModal && selectedAccount && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Receive Installment Payment</h3>
                <p className="text-xs text-slate-400 font-mono">A/C #{selectedAccount.accountNumber}</p>
              </div>
              <button onClick={() => setShowPaymentModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="h-5 w-5" />
              </button>
            </div>

            {lastReceiptNo ? (
              <div className="py-4 text-center space-y-2 bg-emerald-50 rounded-xl p-4 border border-emerald-200 text-emerald-900">
                <CheckCircle className="h-10 w-10 text-emerald-600 mx-auto" />
                <h4 className="font-bold text-sm">Payment Recorded Successfully</h4>
                <p className="text-xs font-mono font-bold">Receipt #: {lastReceiptNo}</p>
                <button
                  onClick={() => {
                    setLastReceiptNo(null);
                    setShowPaymentModal(false);
                  }}
                  className="mt-2 px-4 py-1.5 rounded-lg bg-emerald-700 text-white font-bold text-xs"
                >
                  Done
                </button>
              </div>
            ) : (
              <form onSubmit={handlePaymentSubmit} className="space-y-3.5 text-xs">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                  <p className="font-bold text-slate-900">{selectedAccount.customerName}</p>
                  <p className="text-slate-500">{selectedAccount.productName}</p>
                  <div className="flex justify-between pt-1 border-t border-slate-200 font-mono">
                    <span>Monthly Due: ₨ {selectedAccount.monthlyInstallment.toLocaleString()}</span>
                    <span className="text-rose-700">Remaining: ₨ {selectedAccount.remainingBalance.toLocaleString()}</span>
                  </div>
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Amount Received (₨) *</label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={paymentAmount || ''}
                    onChange={e => setPaymentAmount(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-200 p-2.5 font-mono text-sm font-extrabold"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Payment Method</label>
                  <select
                    value={paymentMethod}
                    onChange={e => setPaymentMethod(e.target.value as any)}
                    className="w-full rounded-xl border border-slate-200 bg-white p-2.5 text-xs"
                  >
                    <option value="Cash">Cash Drawer</option>
                    <option value="Bank">Meezan Bank Online</option>
                    <option value="Cheque">Cross Cheque</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Remarks</label>
                  <input
                    type="text"
                    value={paymentRemarks}
                    onChange={e => setPaymentRemarks(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 p-2.5 text-xs"
                  />
                </div>
                <div className="flex gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowPaymentModal(false)}
                    className="flex-1 rounded-xl border border-slate-200 py-2.5 font-medium text-slate-600"
                  >
                    Cancel
                  </button>
                  <button type="submit" className="flex-1 rounded-xl bg-emerald-600 py-2.5 font-bold text-white hover:bg-emerald-700">
                    Confirm Receipt
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Schedule Inspector Modal */}
      {selectedAccount &&
        !showPaymentModal &&
        !showCloseModal &&
        !showEditModal &&
        !showRescheduleModal &&
        !showCommitmentModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
            <div className="w-full max-w-2xl rounded-2xl bg-white p-6 shadow-2xl space-y-4 max-h-[85vh] overflow-y-auto">
              <div className="flex items-start justify-between pb-3 border-b border-slate-100 gap-3">
                <div className="flex items-center gap-3">
                  {selectedAccount.customerPhoto && (
                    <img
                      src={selectedAccount.customerPhoto}
                      alt={selectedAccount.customerName}
                      className="h-14 w-14 rounded-xl object-cover border border-slate-200 shrink-0"
                    />
                  )}
                  <div>
                    <h3 className="text-base font-bold text-slate-900">
                      Installment Schedule — A/C #{selectedAccount.accountNumber}
                    </h3>
                    <p className="text-xs text-slate-500 font-medium">
                      {selectedAccount.customerName}
                      {selectedAccount.customerFatherName ? ` s/o ${selectedAccount.customerFatherName}` : ''} •{' '}
                      {selectedAccount.productName}
                      {(selectedAccount.locationSector || selectedAccount.subArea)
                        ? ` • Area: ${[selectedAccount.locationSector, selectedAccount.subArea].filter(Boolean).join(' / ')}`
                        : ''}
                    </p>
                  </div>
                </div>
                <button onClick={() => setSelectedAccount(null)} className="text-slate-400 hover:text-slate-600">
                  <X className="h-5 w-5" />
                </button>
              </div>

              {(selectedAccount.guarantor1Name || selectedAccount.guarantor2Name) && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] bg-slate-50 border border-slate-200 rounded-xl p-3">
                  <div>
                    <p className="font-bold text-slate-700 uppercase text-[10px]">1st Guarantor / Zamin</p>
                    <p className="font-semibold text-slate-900">
                      {selectedAccount.guarantor1Name || '—'}
                      {selectedAccount.guarantor1FatherName ? ` s/o ${selectedAccount.guarantor1FatherName}` : ''}
                    </p>
                    <p className="text-slate-500">
                      {selectedAccount.guarantor1Phone || '—'} • CNIC: {selectedAccount.guarantor1Cnic || '—'}
                      {selectedAccount.guarantor1Relation ? ` (${selectedAccount.guarantor1Relation})` : ''}
                    </p>
                    {selectedAccount.guarantor1Address && (
                      <p className="text-slate-500">Address: {selectedAccount.guarantor1Address}</p>
                    )}
                  </div>
                  <div>
                    <p className="font-bold text-slate-700 uppercase text-[10px]">2nd Guarantor / Zamin</p>
                    <p className="font-semibold text-slate-900">
                      {selectedAccount.guarantor2Name || '—'}
                      {selectedAccount.guarantor2FatherName ? ` s/o ${selectedAccount.guarantor2FatherName}` : ''}
                    </p>
                    <p className="text-slate-500">
                      {selectedAccount.guarantor2Phone || '—'} • CNIC: {selectedAccount.guarantor2Cnic || '—'}
                      {selectedAccount.guarantor2Relation ? ` (${selectedAccount.guarantor2Relation})` : ''}
                    </p>
                    {selectedAccount.guarantor2Address && (
                      <p className="text-slate-500">Address: {selectedAccount.guarantor2Address}</p>
                    )}
                  </div>
                </div>
              )}

              <div className="border border-slate-200 rounded-xl overflow-hidden text-xs">
                <table className="w-full text-left">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase text-[10px]">
                    <tr>
                      <th className="py-2.5 px-3">Inst #</th>
                      <th className="py-2.5 px-3">Due Date</th>
                      <th className="py-2.5 px-3 text-right">Due Amount</th>
                      <th className="py-2.5 px-3 text-right">Paid</th>
                      <th className="py-2.5 px-3 text-center">Status</th>
                      <th className="py-2.5 px-3 font-mono">Receipt #</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {selectedAccount.schedule.map(item => (
                      <tr key={item.installmentNumber} className="hover:bg-slate-50/50">
                        <td className="py-2.5 px-3 font-bold text-slate-700">#{item.installmentNumber}</td>
                        <td className="py-2.5 px-3 text-slate-600">{item.dueDate}</td>
                        <td className="py-2.5 px-3 text-right font-mono font-semibold">₨ {item.totalDue.toLocaleString()}</td>
                        <td className="py-2.5 px-3 text-right font-mono text-emerald-700">₨ {item.paidAmount.toLocaleString()}</td>
                        <td className="py-2.5 px-3 text-center">
                          <Badge
                            variant={item.status === 'Paid' ? 'success' : item.status === 'Overdue' ? 'danger' : 'neutral'}
                            size="sm"
                          >
                            {item.status}
                          </Badge>
                        </td>
                        <td className="py-2.5 px-3 font-mono text-[11px] text-slate-500">{item.receiptNo || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {selectedAccount.rescheduleHistory && selectedAccount.rescheduleHistory.length > 0 && (
                <div className="p-3 rounded-xl bg-indigo-50 border border-indigo-200 space-y-1.5 text-xs">
                  <p className="font-bold text-indigo-900">Plan Reschedule History</p>
                  {selectedAccount.rescheduleHistory.map((h, i) => (
                    <p key={i} className="text-indigo-800">
                      {h.date}: ₨ {h.previousMonthly.toLocaleString()} → ₨ {h.newMonthly.toLocaleString()}/mo ({h.newTenure} total months) — {h.reason}
                    </p>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

      {/* Reschedule Plan Modal */}
      {showRescheduleModal && selectedAccount && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <h3 className="text-sm font-bold text-slate-900">
                Reschedule Installment Plan (#{selectedAccount.accountNumber})
              </h3>
              <button onClick={() => setShowRescheduleModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="text-xs text-slate-600">
              Remaining balance <strong>₨ {selectedAccount.remainingBalance.toLocaleString()}</strong> will be re-spread
              across your chosen remaining months while preserving paid installments.
            </p>
            <form onSubmit={handleRescheduleSubmit} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Remaining Tenure (Months) *</label>
                <input
                  type="number"
                  min={1}
                  max={48}
                  required
                  value={rescheduleTenure}
                  onChange={e => setRescheduleTenure(Number(e.target.value) || 1)}
                  className="w-full rounded-xl border border-slate-200 p-2.5 font-mono font-bold"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">First Rescheduled Due Date *</label>
                <input
                  type="date"
                  required
                  value={rescheduleStartDate}
                  onChange={e => setRescheduleStartDate(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 p-2.5"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Reason *</label>
                <input
                  type="text"
                  required
                  value={rescheduleReason}
                  onChange={e => setRescheduleReason(e.target.value)}
                  placeholder="e.g. Customer seasonal income adjustment"
                  className="w-full rounded-xl border border-slate-200 p-2.5"
                />
              </div>
              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowRescheduleModal(false)}
                  className="flex-1 rounded-xl border border-slate-200 py-2 font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button type="submit" className="flex-1 rounded-xl bg-indigo-600 hover:bg-indigo-700 py-2 font-bold text-white">
                  Apply Reschedule
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Log Commitment Modal */}
      {showCommitmentModal && selectedAccount && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <h3 className="text-sm font-bold text-slate-900">
                Log Payment Commitment (#{selectedAccount.accountNumber})
              </h3>
              <button onClick={() => setShowCommitmentModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSaveCommitmentSubmit} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Promised Payment Date *</label>
                <input
                  type="date"
                  required
                  value={commitDate}
                  onChange={e => setCommitDate(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 p-2.5"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Promised Amount (₨) *</label>
                <input
                  type="number"
                  min={1}
                  required
                  value={commitAmount}
                  onChange={e => setCommitAmount(Number(e.target.value) || 0)}
                  className="w-full rounded-xl border border-slate-200 p-2.5 font-mono font-bold"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Follow-up Notes</label>
                <input
                  type="text"
                  value={commitNotes}
                  onChange={e => setCommitNotes(e.target.value)}
                  placeholder="Customer promised payment after salary..."
                  className="w-full rounded-xl border border-slate-200 p-2.5"
                />
              </div>
              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCommitmentModal(false)}
                  className="flex-1 rounded-xl border border-slate-200 py-2 font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button type="submit" className="flex-1 rounded-xl bg-amber-600 hover:bg-amber-700 py-2 font-bold text-white">
                  Save Commitment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Send SMS Reminder Modal */}
      {showSmsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <h3 className="text-sm font-bold text-slate-900">
                Dispatch SMS Payment Reminder ({smsRecipients.length} recipient{smsRecipients.length === 1 ? '' : 's'})
              </h3>
              <button onClick={() => setShowSmsModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSendSmsSubmit} className="space-y-3 text-xs">
              <div className="max-h-24 overflow-y-auto p-2 rounded-xl bg-slate-50 border border-slate-200 text-[11px] text-slate-600">
                {smsRecipients.length > 0
                  ? smsRecipients.map(r => `${r.name} (${r.phone})`).join(', ')
                  : 'No eligible recipients with phone numbers found.'}
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">SMS Message *</label>
                <textarea
                  rows={4}
                  required
                  maxLength={600}
                  value={smsMessage}
                  onChange={e => setSmsMessage(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 p-2.5 text-xs"
                />
              </div>
              {smsError && (
                <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs">{smsError}</div>
              )}
              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowSmsModal(false)}
                  className="flex-1 rounded-xl border border-slate-200 py-2 font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={smsSending || smsRecipients.length === 0}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 py-2 font-bold text-white"
                >
                  {smsSending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
                  <span>{smsSending ? 'Sending...' : 'Send SMS'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Early Account Closure Modal */}
      {showCloseModal && selectedAccount && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <h3 className="text-sm font-bold text-slate-900">Early Settlement & Account Closure</h3>
              <button onClick={() => setShowCloseModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleCloseEarlySubmit} className="space-y-3 text-xs">
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-950">
                <p className="font-bold">
                  {selectedAccount.customerName} (#{selectedAccount.accountNumber})
                </p>
                <p>
                  Remaining Balance: <strong>₨ {selectedAccount.remainingBalance.toLocaleString()}</strong>
                </p>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Final Settlement Amount (₨) *</label>
                <input
                  type="number"
                  min={0}
                  required
                  value={settlementAmount}
                  onChange={e => setSettlementAmount(Number(e.target.value) || 0)}
                  className="w-full rounded-xl border border-slate-200 p-2.5 font-mono font-bold"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Payment Method</label>
                <select
                  value={settlementMethod}
                  onChange={e => setSettlementMethod(e.target.value as any)}
                  className="w-full rounded-xl border border-slate-200 bg-white p-2.5"
                >
                  <option value="Cash">Cash Drawer</option>
                  <option value="Bank">Meezan Bank Online</option>
                  <option value="Cheque">Cheque</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Closure Remarks</label>
                <input
                  type="text"
                  value={settlementNotes}
                  onChange={e => setSettlementNotes(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 p-2.5"
                />
              </div>
              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCloseModal(false)}
                  className="flex-1 rounded-xl border border-slate-200 py-2.5 font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button type="submit" className="flex-1 rounded-xl bg-amber-600 hover:bg-amber-700 py-2.5 font-bold text-white">
                  Close Account
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Plan / Dual Guarantors / Sector Modal */}
      {showEditModal && selectedAccount && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="w-full max-w-2xl rounded-2xl bg-white p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <h3 className="text-sm font-bold text-slate-900">Edit Guarantors, Area/Sub-Area & Photo</h3>
              <button onClick={() => setShowEditModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleEditPlanSubmit} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Customer Father Name</label>
                  <input
                    type="text"
                    value={editCustomerFatherName}
                    onChange={e => setEditCustomerFatherName(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 p-2"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Area / Sector</label>
                  <input
                    type="text"
                    value={editLocationSector}
                    onChange={e => setEditLocationSector(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 p-2"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Sub-Area / Block (4B, 4A)</label>
                  <input
                    type="text"
                    value={editSubArea}
                    onChange={e => setEditSubArea(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 p-2"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Alternate Mobile</label>
                  <input
                    type="text"
                    value={editMobile2}
                    onChange={e => setEditMobile2(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 p-2"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Profession</label>
                  <input
                    type="text"
                    value={editProfession}
                    onChange={e => setEditProfession(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 p-2"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Reference</label>
                  <input
                    type="text"
                    value={editReferenceName}
                    onChange={e => setEditReferenceName(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 p-2"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                <span className="font-semibold text-slate-700">Customer / Form Photo</span>
                {editCustomerPhoto ? (
                  <div className="flex items-center gap-2">
                    <img
                      src={editCustomerPhoto}
                      alt="Customer Form"
                      className="h-10 w-10 rounded-lg object-cover border border-slate-300"
                    />
                    <button
                      type="button"
                      onClick={() => setEditCustomerPhoto('')}
                      className="px-2 py-1 rounded-lg bg-rose-50 text-rose-700 border border-rose-200 text-[11px] font-semibold"
                    >
                      Remove
                    </button>
                  </div>
                ) : (
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-dashed border-blue-300 bg-blue-50 text-blue-700 font-bold cursor-pointer">
                    <Camera className="h-3.5 w-3.5" />
                    <span>Upload Photo</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={e => handlePhotoFileSelect(e, setEditCustomerPhoto)}
                      className="hidden"
                    />
                  </label>
                )}
              </div>

              <p className="font-bold text-slate-700 pt-1">1st Guarantor / Zamin (Optional)</p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                <input
                  type="text"
                  placeholder="Guarantor 1 Name"
                  value={editGuarantorName}
                  onChange={e => setEditGuarantorName(e.target.value)}
                  className="rounded-xl border border-slate-200 p-2"
                />
                <input
                  type="text"
                  placeholder="Father Name (Waldiyat)"
                  value={editGuarantorFatherName}
                  onChange={e => setEditGuarantorFatherName(e.target.value)}
                  className="rounded-xl border border-slate-200 p-2"
                />
                <input
                  type="text"
                  placeholder="Guarantor 1 Phone"
                  value={editGuarantorPhone}
                  onChange={e => setEditGuarantorPhone(e.target.value)}
                  className="rounded-xl border border-slate-200 p-2"
                />
                <input
                  type="text"
                  placeholder="Guarantor 1 CNIC"
                  value={editGuarantorCnic}
                  onChange={e => setEditGuarantorCnic(e.target.value)}
                  className="rounded-xl border border-slate-200 p-2"
                />
                <input
                  type="text"
                  placeholder="Relation"
                  value={editGuarantorRel}
                  onChange={e => setEditGuarantorRel(e.target.value)}
                  className="rounded-xl border border-slate-200 p-2"
                />
                <input
                  type="text"
                  placeholder="Address (Pata)"
                  value={editGuarantorAddress}
                  onChange={e => setEditGuarantorAddress(e.target.value)}
                  className="rounded-xl border border-slate-200 p-2"
                />
              </div>

              <p className="font-bold text-slate-700 pt-1">2nd Guarantor / Zamin (Optional)</p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                <input
                  type="text"
                  placeholder="Guarantor 2 Name"
                  value={editGuarantor2Name}
                  onChange={e => setEditGuarantor2Name(e.target.value)}
                  className="rounded-xl border border-slate-200 p-2"
                />
                <input
                  type="text"
                  placeholder="Father Name (Waldiyat)"
                  value={editGuarantor2FatherName}
                  onChange={e => setEditGuarantor2FatherName(e.target.value)}
                  className="rounded-xl border border-slate-200 p-2"
                />
                <input
                  type="text"
                  placeholder="Guarantor 2 Phone"
                  value={editGuarantor2Phone}
                  onChange={e => setEditGuarantor2Phone(e.target.value)}
                  className="rounded-xl border border-slate-200 p-2"
                />
                <input
                  type="text"
                  placeholder="Guarantor 2 CNIC"
                  value={editGuarantor2Cnic}
                  onChange={e => setEditGuarantor2Cnic(e.target.value)}
                  className="rounded-xl border border-slate-200 p-2"
                />
                <input
                  type="text"
                  placeholder="Relation"
                  value={editGuarantor2Rel}
                  onChange={e => setEditGuarantor2Rel(e.target.value)}
                  className="rounded-xl border border-slate-200 p-2"
                />
                <input
                  type="text"
                  placeholder="Address (Pata)"
                  value={editGuarantor2Address}
                  onChange={e => setEditGuarantor2Address(e.target.value)}
                  className="rounded-xl border border-slate-200 p-2"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Recovery Officer</label>
                  <input
                    type="text"
                    value={editOfficerName}
                    onChange={e => setEditOfficerName(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 p-2"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Account Notes</label>
                  <input
                    type="text"
                    value={editNotes}
                    onChange={e => setEditNotes(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 p-2"
                  />
                </div>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowEditModal(false)}
                  className="flex-1 rounded-xl border border-slate-200 py-2.5 font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button type="submit" className="flex-1 rounded-xl bg-blue-600 hover:bg-blue-700 py-2.5 font-bold text-white">
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
