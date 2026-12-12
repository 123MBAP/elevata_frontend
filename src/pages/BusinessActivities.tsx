import { motion } from 'framer-motion';
import { Fragment, useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { formatRWF, ProductItem, Sale, PurchaseTransaction, CashInTransaction, CashOutTransaction, OtherActivity } from '../lib/mockData';
import { CASH_IN_REASONS, CASH_OUT_CATEGORIES, isCreditPayment, toLocalInputDate } from '../lib/ledgerClassification';
import { useBusinessTemplate, unitLabel } from '../lib/categoryTemplate';
import { DEFAULT_USEFUL_LIFE, suggestedLife } from '../lib/balanceSheet';
import { apiRequest } from '../lib/api';
import { MAINTENANCE_CATEGORY, registeredEquipment } from '../lib/maintenance';
import {
  PURCHASE_COST_TYPES,
  PURCHASE_EXTRA_COST,
  STOCK_COST_TYPES,
  extraCostsByPurchase,
  planLandedCost,
  purchaseUnitCosts
} from '../lib/purchaseCosts';
import {
  CREDIT_STATE_LABEL,
  RECEIVABLE_COLLECTED,
  SUPPLIER_SETTLEMENT,
  creditPurchaseBalances,
  creditSaleBalances,
  type CreditPurchaseBalance,
  type CreditSaleBalance
} from '../lib/receivables';
import { Button } from '../assets/components/ui/button';
import { Card, CardContent } from '../assets/components/ui/card';
import { Input } from '../assets/components/ui/input';
import CreateProductModal from '../assets/components/CreateProductModal';
import EditProductModal from '../assets/components/EditProductModal';
import ContactSearch from '../assets/components/ContactSearch';
import SaleModelFields from '../assets/components/SaleModelFields';
import {
  LINE_TYPES,
  buildSaleDetails,
  emptySaleDetails,
  rentalDays,
  saleColumns,
  saleDetailPairs,
  saleHeadline,
  saleModelConfig,
  validateSaleDetails,
  type LineType
} from '../lib/saleModels';
import { customerDirectory, supplierDirectory, type Contact } from '../lib/contacts';
import { cleanProjectName, knownProjects } from '../lib/projects';
import {
  ShoppingBag,
  ArrowDownLeft,
  ArrowUpRight,
  Plus,
  Trash2,
  Coins,
  ArrowDownUp,
  Eye,
  Search,
  FileText,
  Activity,
  Check,
  X,
  Truck,
  NotebookPen,
  CheckCircle,
  AlertCircle,
  Bell,
  Users,
  Briefcase
} from 'lucide-react';
import ProjectsWorkspace from '../assets/components/ProjectsWorkspace';
import ProjectLinkPicker from '../assets/components/ProjectLinkPicker';
import { useProjects, type ProjectLink } from '../lib/projectsApi';
import BackToQuickActions from '../assets/components/BackToQuickActions';

export const UNIT_SELECT_OPTIONS = [
  { value: 'pcs', label: 'pcs (Pieces)' },
  { value: 'kgs', label: 'kgs (Kilograms)' },
  { value: 'l', label: 'L (Liters)' },
  { value: 'meters', label: 'm (Meters)' },
  { value: 'm²', label: 'm² (Square Meters)' },
  { value: 'dozen', label: 'dozen (12 pcs)' },
  { value: 'box', label: 'box (Boxes)' },
  { value: 'bag', label: 'bag (Bags / Sacks)' },
  { value: 'tons', label: 'tons (Metric Tons)' },
  { value: 'packs', label: 'packs (Packs)' },
  { value: 'pairs', label: 'pairs (Pairs)' },
  { value: 'other', label: 'other (Custom)' }
];

export type ActivityTab = 'sales' | 'purchases' | 'cash_in' | 'cash_out' | 'projects' | 'other';

interface BusinessActivitiesProps {
  defaultTab?: ActivityTab | 'expenses';
}

export default function BusinessActivities({ defaultTab = 'sales' }: BusinessActivitiesProps) {
  const {
    activeSme,
    products,
    createProduct,
    updateProduct,
    deleteProduct,
    recordSaleTransaction,
    deleteSale,
    addExpense,
    deleteExpense,
    addPurchase,
    deletePurchase,
    addCashIn,
    deleteCashIn,
    addCashOut,
    deleteCashOut,
    addOtherActivity,
    deleteOtherActivity,
    refreshSales,
    refreshProducts,
    refreshBusinessData,
    applications
  } = useApp();

  // Category template: wording, journals, units, segments and extra categories for this kind of business.
  const { template } = useBusinessTemplate(activeSme.businessType, activeSme.businessSubType);
  const T = template.terms;
  const unitOptions = template.units.map((u) => ({ value: u, label: unitLabel(u) }));
  const standardExpenseValues = new Set(CASH_OUT_CATEGORIES.map((c) => c.value.toLowerCase()));
  const sectorExpenseCategories = template.expenseCategories.filter((c) => !standardExpenseValues.has(c.toLowerCase()));
  const defaultSegment = template.customerSegments[0]?.value || 'retail';
  // How this business earns money decides the extra sale details (project, rental, job card…).
  const revenueModel = template.revenueModel;
  const subTypeKey = activeSme.businessSubType || null;
  const saleCols = saleColumns(revenueModel, T.product);
  // Contract businesses tag invoices, materials and other costs with a project to see its profit.
  const tracksProjects = revenueModel === 'project';
  const projectOptions = tracksProjects ? knownProjects(activeSme) : [];

  const [searchParams, setSearchParams] = useSearchParams();
  const urlTab = searchParams.get('tab');

  // Normalize initial tab (treat legacy 'expenses' as 'cash_out')
  const initialTab: ActivityTab = (urlTab === 'expenses' ? 'cash_out' : (urlTab as ActivityTab)) || (defaultTab === 'expenses' ? 'cash_out' : defaultTab) || 'sales';
  const [activeTab, setActiveTab] = useState<ActivityTab>(initialTab);

  // Client projects: their own tab, and the open ones can be linked from purchases and expenses.
  const projectsState = useProjects();
  const openProjects = projectsState.open;
  // Invoice "project" suggestions: open projects first, then names used on older records.
  const projectNameOptions = Array.from(new Set([...openProjects.map((p) => p.name), ...projectOptions]));

  // Modals & UI View States
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<ProductItem | null>(null);
  const [showAttentionBanner, setShowAttentionBanner] = useState(true);
  const [showLedgerView, setShowLedgerView] = useState(true);
  const [showKeypadModal, setShowKeypadModal] = useState(false);
  const [notificationPermission, setNotificationPermission] = useState<NotificationPermission | 'unsupported'>('default');

  // Check notification permission on mount
  useEffect(() => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      setNotificationPermission(Notification.permission);
      if (Notification.permission === 'granted') {
        setShowAttentionBanner(false);
      }
    } else {
      setNotificationPermission('unsupported');
    }
  }, []);

  const sendDesktopNotification = (title: string, body: string) => {
    if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
      try {
        new Notification(title, {
          body,
          icon: '/favicon.ico'
        });
      } catch (e) {
        console.error('Error firing desktop notification:', e);
      }
    }
  };

  const handleEnableNotifications = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      showError('Desktop notifications are not supported by this browser.');
      return;
    }

    try {
      const permission = await Notification.requestPermission();
      setNotificationPermission(permission);

      if (permission === 'granted') {
        sendDesktopNotification(
          'Elevata 360 • Notifications Enabled',
          'You will now receive instant desktop alerts for sales, restock, and accounting transactions.'
        );
        showToast('Desktop notifications enabled successfully!');
        setShowAttentionBanner(false);
      } else if (permission === 'denied') {
        showError('Desktop notifications were blocked in browser settings.');
      }
    } catch (err) {
      console.error('Failed to request notification permission:', err);
    }
  };

  // Toast feedback
  const [toastMessage, setToastMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);
  const showToast = (text: string, type: 'success' | 'error' = 'success') => {
    setToastMessage({ text, type });
    setTimeout(() => setToastMessage(null), type === 'error' ? 6000 : 3500);
  };
  const showError = (text: string) => showToast(text, 'error');
  const errorText = (err: unknown, fallback: string) => (err instanceof Error && err.message ? err.message : fallback);

  useEffect(() => {
    refreshSales();
    refreshProducts();
  }, []);

  useEffect(() => {
    if (urlTab) {
      const resolvedTab = urlTab === 'expenses' ? 'cash_out' : (urlTab as ActivityTab);
      if (['sales', 'purchases', 'cash_in', 'cash_out', 'projects', 'other'].includes(resolvedTab)) {
        setActiveTab(resolvedTab);
      }
    } else if (defaultTab) {
      setActiveTab(defaultTab === 'expenses' ? 'cash_out' : defaultTab);
    }
  }, [urlTab, defaultTab]);

  // Quick Actions deep link: /activities?action=add-product opens the product modal once.
  useEffect(() => {
    if (searchParams.get('action') !== 'add-product') return;
    setIsCreateModalOpen(true);
    const next = new URLSearchParams(searchParams);
    next.delete('action');
    setSearchParams(next, { replace: true });
  }, [searchParams, setSearchParams]);

  // Keep the selected journal tab in view when the tab row scrolls sideways (phones).
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const tab = document.querySelector<HTMLElement>(`[data-activity-tab="${activeTab}"]`);
      const row = tab?.parentElement;
      if (!tab || !row) return;
      const offset = tab.getBoundingClientRect().left - row.getBoundingClientRect().left;
      row.scrollTo({ left: row.scrollLeft + offset - (row.clientWidth - tab.offsetWidth) / 2, behavior: 'smooth' });
    });
    return () => cancelAnimationFrame(frame);
  }, [activeTab]);

  const handleSelectTab = (tabId: ActivityTab) => {
    setActiveTab(tabId);
    setSearchParams({ tab: tabId }, { replace: true });
  };

  // ==========================================
  // TAB 1: SALES STATE
  // ==========================================
  const [saleCustomer, setSaleCustomer] = useState('');
  const [saleCustomerSegment, setSaleCustomerSegment] = useState('retail');

  // Keep form choices valid when the category template loads or changes.
  useEffect(() => {
    if (!template.customerSegments.some((seg) => seg.value === saleCustomerSegment)) {
      setSaleCustomerSegment(defaultSegment);
    }
    if (activeTab !== 'projects' && template.journals[activeTab]?.enabled === false) {
      const firstEnabled = (Object.keys(template.journals) as Exclude<ActivityTab, 'projects'>[]).find((key) => template.journals[key].enabled);
      if (firstEnabled) setActiveTab(firstEnabled);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [template]);
  const [saleDeliveryLocation, setSaleDeliveryLocation] = useState('');
  const [saleContact, setSaleContact] = useState('');
  const [salePaymentMethod, setSalePaymentMethod] = useState('Cash');
  const [saleDate, setSaleDate] = useState(() => toLocalInputDate());
  const [saleInvoiceRef, setSaleInvoiceRef] = useState('');
  const [saleTin, setSaleTin] = useState('');
  const [saleNotes, setSaleNotes] = useState('');
  const newSaleRow = (id = '1') => ({ id, productId: '', product: '', unit: 'pcs', price: 0, quantity: 1, availableStock: 0, lineType: '' as LineType | '' });
  const [saleItems, setSaleItems] = useState([newSaleRow()]);
  const [isSubmittingSale, setIsSubmittingSale] = useState(false);
  const [saleDetails, setSaleDetails] = useState<Record<string, string>>({});
  const setSaleDetail = (key: string, value: string) => setSaleDetails((prev) => ({ ...prev, [key]: value }));
  const resetSaleDetails = () => setSaleDetails(emptySaleDetails(revenueModel, subTypeKey));
  useEffect(() => {
    resetSaleDetails();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [revenueModel, subTypeKey]);

  // Saved customers / suppliers (from past records) for search-and-fill.
  const savedCustomers = customerDirectory(activeSme);
  const savedSuppliers = supplierDirectory(activeSme);
  const fillCustomer = (c: Contact) => {
    setSaleCustomer(c.name);
    setSaleContact(c.phone || '');
    setSaleTin(c.tin || '');
    if (c.segment) setSaleCustomerSegment(c.segment);
    if (c.location) setSaleDeliveryLocation(c.location);
  };

  const handleAddSaleItem = () => {
    setSaleItems(prev => [
      ...prev,
      newSaleRow(Date.now().toString())
    ]);
  };

  const handleDeleteSaleRow = (id: string) => {
    if (saleItems.length <= 1) return;
    setSaleItems(prev => prev.filter(item => item.id !== id));
  };

  const handleSaleItemChange = (id: string, field: string, value: any) => {
    setSaleItems(prev => prev.map(item => {
      if (item.id === id) {
        if (field === 'productId') {
          const selectedProd = products.find(p => p.id === value);
          if (selectedProd) {
            return {
              ...item,
              productId: value,
              product: selectedProd.name,
              unit: selectedProd.unit || 'pcs',
              price: selectedProd.unitPrice || 0,
              availableStock: selectedProd.stockQuantity || 0,
              lineType: item.lineType || (revenueModel === 'job_card' ? 'part' : '')
            };
          }
        }
        return { ...item, [field]: value };
      }
      return item;
    }));
  };

  const saleTotal = saleItems.reduce((sum, item) => sum + (Number(item.price || 0) * Number(item.quantity || 0)), 0);

  // ---- Revenue-model helpers for the sale form ----
  const jobSubtotal = (type: LineType) =>
    saleItems
      .filter((item) => (item.lineType || (item.productId ? 'part' : 'labour')) === type)
      .reduce((sum, item) => sum + Number(item.price || 0) * Number(item.quantity || 0), 0);
  const rentDays = revenueModel === 'rental' ? rentalDays(saleDetails.startDate, saleDetails.endDate) : 0;
  const PERIOD_DAYS: Record<string, number> = { day: 1, week: 7, month: 30 };
  const applyRentalDays = () =>
    setSaleItems((prev) =>
      prev.map((item) => {
        const per = PERIOD_DAYS[item.unit];
        return per ? { ...item, quantity: Math.round((rentDays / per) * 100) / 100 || 1 } : item;
      })
    );
  const commissionAmount =
    revenueModel === 'commission' && saleDetails.dealValue && saleDetails.commissionRate
      ? Math.round((Number(saleDetails.dealValue) * Number(saleDetails.commissionRate)) / 100)
      : 0;
  const applyCommission = () =>
    setSaleItems((prev) => [
      { ...prev[0], product: prev[0].product || (prev[0].productId ? '' : 'Commission'), quantity: 1, price: commissionAmount },
      ...prev.slice(1)
    ]);
  const retention = revenueModel === 'project' ? Number(saleDetails.retention || 0) : 0;
  const hintRow = 'flex flex-wrap items-center gap-2 border-b border-slate-200 bg-sky-50/60 px-4 py-2 text-xs text-slate-700';
  const saleDetailsFooter =
    rentDays > 0 ? (
      <p className={hintRow}>
        <span>
          Rental period: <strong>{rentDays} day{rentDays === 1 ? '' : 's'}</strong>.
        </span>
        <button type="button" onClick={applyRentalDays} className="font-semibold text-info hover:underline cursor-pointer">
          Set quantities on day / week / month lines
        </button>
      </p>
    ) : commissionAmount > 0 ? (
      <p className={hintRow}>
        <span>
          Commission: <strong>{formatRWF(commissionAmount)}</strong>.
        </span>
        <button type="button" onClick={applyCommission} className="font-semibold text-info hover:underline cursor-pointer">
          Use as the first line amount
        </button>
      </p>
    ) : retention > 0 ? (
      <p className={hintRow}>
        {retention > saleTotal ? (
          'Retention is more than this invoice total.'
        ) : (
          <>
            Client pays now <strong>{formatRWF(saleTotal - retention)}</strong>; <strong>{formatRWF(retention)}</strong> retention is collected later.
          </>
        )}
      </p>
    ) : null;

  const handleRecordSale = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!saleCustomer.trim()) {
      showError('Please enter the customer name.');
      return;
    }

    const validItems = saleItems.filter(item => (item.product || item.productId) && Number(item.quantity) > 0);
    if (validItems.length === 0) {
      showError('Please add at least one product line with a quantity.');
      return;
    }
    const detailsProblem = validateSaleDetails(revenueModel, subTypeKey, saleDetails);
    if (detailsProblem) {
      showError(detailsProblem);
      return;
    }

    try {
      setIsSubmittingSale(true);
      const metaParts = [
        saleCustomerSegment ? `Segment: ${saleCustomerSegment}` : null,
        saleDeliveryLocation ? `Location: ${saleDeliveryLocation}` : null,
        saleTin ? `TIN: ${saleTin}` : null,
        saleNotes.trim() || null
      ].filter(Boolean).join(' | ');

      await recordSaleTransaction({
        customer: saleCustomer.trim(),
        customerContact: saleContact.trim() || undefined,
        invoiceNumber: saleInvoiceRef.trim() || undefined,
        // A credit sale is not paid yet: it is owed by the customer until collected.
        paymentStatus: isCreditPayment(salePaymentMethod) ? 'Pending' : 'Completed',
        paymentMethod: salePaymentMethod,
        date: saleDate,
        notes: metaParts || undefined,
        details: buildSaleDetails(revenueModel, subTypeKey, saleDetails),
        items: validItems.map(item => ({
          productId: item.productId || undefined,
          productName: item.product,
          unit: item.unit,
          quantity: Number(item.quantity),
          unitPrice: Number(item.price),
          ...(revenueModel === 'job_card'
            ? { details: { lineType: (item.lineType || (item.productId ? 'part' : 'labour')) as LineType } }
            : {})
        }))
      });

      showToast(`Sale of ${formatRWF(saleTotal)} to "${saleCustomer}" recorded successfully!`);
      sendDesktopNotification('Sale Recorded', `Sale of ${formatRWF(saleTotal)} to "${saleCustomer}" logged successfully.`);

      // Reset all sales form fields
      setSaleCustomer('');
      setSaleCustomerSegment(defaultSegment);
      setSaleDeliveryLocation('');
      setSaleContact('');
      setSalePaymentMethod('Cash');
      setSaleInvoiceRef('');
      setSaleTin('');
      setSaleNotes('');
      setSaleItems([newSaleRow()]);
      resetSaleDetails();
    } catch (err) {
      showError(errorText(err, 'Failed to record sale.'));
    } finally {
      setIsSubmittingSale(false);
    }
  };

  // ==========================================
  // TAB 2: PURCHASES / INTAKE STATE
  // ==========================================
  const [purchaseSupplier, setPurchaseSupplier] = useState('');
  const [purchasePaymentMethod, setPurchasePaymentMethod] = useState('Cash');
  const [purchaseInvoiceRef, setPurchaseInvoiceRef] = useState('');
  const [purchaseDate, setPurchaseDate] = useState(() => toLocalInputDate());
  const [purchaseSupplierTin, setPurchaseSupplierTin] = useState('');
  const [purchaseSupplierContact, setPurchaseSupplierContact] = useState('');
  const [purchaseReceivedBy, setPurchaseReceivedBy] = useState('');
  const [purchaseLink, setPurchaseLink] = useState<ProjectLink | null>(null);
  const purchaseLinkedProject = purchaseLink ? openProjects.find((p) => p.id === purchaseLink.projectId) : undefined;
  const [purchaseNotes, setPurchaseNotes] = useState('');
  const [purchaseItems, setPurchaseItems] = useState([
    { id: '1', productId: '', name: '', unit: 'pcs', unitPrice: 0, quantity: 1 }
  ]);
  const [isSubmittingPurchase, setIsSubmittingPurchase] = useState(false);

  const handleAddPurchaseRow = () => {
    setPurchaseItems(prev => [
      ...prev,
      { id: Date.now().toString(), productId: '', name: '', unit: 'pcs', unitPrice: 0, quantity: 1 }
    ]);
  };

  const handleDeletePurchaseRow = (id: string) => {
    if (purchaseItems.length <= 1) return;
    setPurchaseItems(prev => prev.filter(item => item.id !== id));
  };

  const handlePurchaseItemChange = (id: string, field: string, value: any) => {
    setPurchaseItems(prev => prev.map(item => {
      if (item.id === id) {
        if (field === 'productId') {
          const selectedProd = products.find(p => p.id === value);
          if (selectedProd) {
            return {
              ...item,
              productId: value,
              name: selectedProd.name,
              unit: selectedProd.unit || 'pcs',
              unitPrice: selectedProd.costPrice || selectedProd.unitPrice || 0
            };
          }
        }
        return { ...item, [field]: value };
      }
      return item;
    }));
  };

  const purchaseTotal = purchaseItems.reduce((sum, item) => sum + (Number(item.unitPrice || 0) * Number(item.quantity || 0)), 0);

  const handleRecordPurchase = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!purchaseSupplier.trim()) {
      showError('Please enter the supplier name.');
      return;
    }

    const validItems = purchaseItems.filter(item => (item.name || item.productId) && Number(item.quantity) > 0);
    if (validItems.length === 0) {
      showError('Please add at least one item with a quantity.');
      return;
    }

    try {
      setIsSubmittingPurchase(true);
      const purchaseMeta = [
        purchaseSupplierTin ? `TIN: ${purchaseSupplierTin}` : null,
        purchaseSupplierContact ? `Contact: ${purchaseSupplierContact}` : null,
        purchaseReceivedBy ? `Received By: ${purchaseReceivedBy}` : null,
        // Kept in notes too so the older project report (Reports → Projects) still sees it.
        purchaseLinkedProject ? `Project: ${cleanProjectName(purchaseLinkedProject.name)}` : null,
        purchasePaymentMethod ? `Payment: ${purchasePaymentMethod}` : null,
        purchaseNotes.trim() || null
      ].filter(Boolean).join(' | ');

      await addPurchase(
        activeSme.id,
        purchaseSupplier.trim(),
        validItems,
        purchaseInvoiceRef.trim() || undefined,
        purchasePaymentMethod,
        purchaseMeta,
        purchaseDate,
        purchaseLink || undefined
      );
      if (purchaseLink) projectsState.reload();

      showToast(`Purchase of ${formatRWF(purchaseTotal)} from "${purchaseSupplier}" recorded & stock updated!`);
      sendDesktopNotification('Purchase Recorded', `Purchase of ${formatRWF(purchaseTotal)} from "${purchaseSupplier}" logged.`);

      // Reset all purchase form fields
      setPurchaseSupplier('');
      setPurchaseInvoiceRef('');
      setPurchasePaymentMethod('Cash');
      setPurchaseSupplierTin('');
      setPurchaseSupplierContact('');
      setPurchaseReceivedBy('');
      setPurchaseLink(null);
      setPurchaseNotes('');
      setPurchaseItems([
        { id: '1', productId: '', name: '', unit: 'pcs', unitPrice: 0, quantity: 1 }
      ]);
    } catch (err) {
      showError(errorText(err, 'Failed to record purchase.'));
    } finally {
      setIsSubmittingPurchase(false);
    }
  };

  // ==========================================
  // TAB 3: CASH IN STATE
  // ==========================================
  const [cashInAmount, setCashInAmount] = useState('');
  const [cashInSource, setCashInSource] = useState('');
  const [cashInReason, setCashInReason] = useState('Loan received');
  const [cashInPaymentMethod, setCashInPaymentMethod] = useState('Bank Transfer');
  const [cashInDate, setCashInDate] = useState(() => toLocalInputDate());
  const [cashInBankRef, setCashInBankRef] = useState('');
  const [cashInAccount, setCashInAccount] = useState('');
  const [cashInNotes, setCashInNotes] = useState('');

  const [isSubmittingCashIn, setIsSubmittingCashIn] = useState(false);

  // Credit sales and what customers still owe on them.
  const creditBalances = creditSaleBalances(activeSme);
  const openCreditSales = Array.from(creditBalances.values()).filter((b) => b.outstanding > 0);
  const totalOwedByCustomers = openCreditSales.reduce((sum, b) => sum + b.outstanding, 0);
  const [cashInSaleId, setCashInSaleId] = useState('');

  // Credit purchases and what is still owed to suppliers.
  const purchaseBalances = creditPurchaseBalances(activeSme);
  const openCreditPurchases = Array.from(purchaseBalances.values()).filter((b) => b.outstanding > 0);
  const totalOwedToSuppliers = openCreditPurchases.reduce((sum, b) => sum + b.outstanding, 0);
  const [cashOutPurchaseId, setCashOutPurchaseId] = useState('');
  const linkedCashOutPurchase = cashOutPurchaseId ? purchaseBalances.get(cashOutPurchaseId) : undefined;
  const linkedCashInSale = cashInSaleId ? creditBalances.get(cashInSaleId) : undefined;

  const pickCashInSale = (saleId: string) => {
    setCashInSaleId(saleId);
    const bal = creditBalances.get(saleId);
    if (bal) {
      setCashInSource(bal.sale.customer || 'Customer');
      setCashInAmount(String(bal.outstanding));
    }
  };

  const handleRecordCashIn = async (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(cashInAmount);
    if (!amt || amt <= 0) {
      showError('Please enter an amount greater than 0.');
      return;
    }
    if (!cashInSource.trim()) {
      showError('Please enter where the money came from (bank, investor, owner, customer...).');
      return;
    }
    const linkSale = cashInReason === RECEIVABLE_COLLECTED ? linkedCashInSale : undefined;
    if (linkSale && amt > linkSale.outstanding) {
      showError(`This sale only has ${formatRWF(linkSale.outstanding)} left to pay.`);
      return;
    }

    try {
      setIsSubmittingCashIn(true);
      await addCashIn(activeSme.id, {
        amount: amt,
        source: cashInSource.trim(),
        reason: cashInReason,
        category: cashInReason,
        paymentMethod: cashInPaymentMethod,
        date: cashInDate,
        notes: cashInNotes.trim() || undefined,
        metadata: {
          reference: cashInBankRef.trim() || undefined,
          receivingAccount: cashInAccount.trim() || undefined,
          ...(linkSale ? { saleId: linkSale.saleId, invoiceNumber: linkSale.sale.invoiceNumber || undefined } : {})
        }
      });
    } catch (err) {
      showError(errorText(err, 'Failed to save cash in. Nothing was recorded.'));
      return;
    } finally {
      setIsSubmittingCashIn(false);
    }

    showToast(`Cash Inflow of ${formatRWF(amt)} from ${cashInSource} logged successfully!`);
    sendDesktopNotification('Cash Inflow Logged', `Cash Inflow of ${formatRWF(amt)} from ${cashInSource} recorded.`);

    // Reset all cash in form fields
    setCashInAmount('');
    setCashInSource('');
    setCashInReason('Loan received');
    setCashInSaleId('');
    setCashInBankRef('');
    setCashInAccount('');
    setCashInNotes('');
  };

  // Receive payment on a credit sale (from the activities ledger).
  const [receiving, setReceiving] = useState<CreditSaleBalance | null>(null);
  const [receiveAmount, setReceiveAmount] = useState('');
  const [receiveMethod, setReceiveMethod] = useState('Mobile Money');
  const [receiveDate, setReceiveDate] = useState(() => toLocalInputDate());
  const [receiveRef, setReceiveRef] = useState('');
  const [isSubmittingReceive, setIsSubmittingReceive] = useState(false);

  const openReceivePayment = (saleId: string) => {
    const bal = creditBalances.get(saleId);
    if (!bal) return;
    setReceiving(bal);
    setReceiveAmount(String(bal.outstanding));
    setReceiveMethod('Mobile Money');
    setReceiveDate(toLocalInputDate());
    setReceiveRef('');
  };

  const handleReceivePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!receiving) return;
    const amt = Number(receiveAmount);
    if (!amt || amt <= 0) {
      showError('Enter the amount the customer paid.');
      return;
    }
    if (amt > receiving.outstanding) {
      showError(`Only ${formatRWF(receiving.outstanding)} is still owed on this sale.`);
      return;
    }
    try {
      setIsSubmittingReceive(true);
      await addCashIn(activeSme.id, {
        amount: amt,
        source: receiving.sale.customer || 'Customer',
        reason: RECEIVABLE_COLLECTED,
        category: RECEIVABLE_COLLECTED,
        paymentMethod: receiveMethod,
        date: receiveDate,
        metadata: {
          saleId: receiving.saleId,
          invoiceNumber: receiving.sale.invoiceNumber || undefined,
          reference: receiveRef.trim() || undefined
        }
      });
    } catch (err) {
      showError(errorText(err, 'Failed to record the payment. Nothing was saved.'));
      return;
    } finally {
      setIsSubmittingReceive(false);
    }
    const left = receiving.outstanding - amt;
    showToast(
      left > 0
        ? `${formatRWF(amt)} received from ${receiving.sale.customer || 'the customer'}. ${formatRWF(left)} still owed.`
        : `${receiving.sale.customer || 'The customer'} has paid this sale in full.`
    );
    setReceiving(null);
  };

  // Pay a supplier for a credit purchase (from the activities ledger).
  const [paying, setPaying] = useState<CreditPurchaseBalance | null>(null);
  const [payAmount, setPayAmount] = useState('');
  const [payMethod, setPayMethod] = useState('Mobile Money');
  const [payDate, setPayDate] = useState(() => toLocalInputDate());
  const [payRef, setPayRef] = useState('');
  const [isSubmittingPay, setIsSubmittingPay] = useState(false);

  const openPaySupplier = (purchaseId: string) => {
    const bal = purchaseBalances.get(purchaseId);
    if (!bal) return;
    setPaying(bal);
    setPayAmount(String(bal.outstanding));
    setPayMethod('Mobile Money');
    setPayDate(toLocalInputDate());
    setPayRef('');
  };

  const handlePaySupplier = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!paying) return;
    const amt = Number(payAmount);
    if (!amt || amt <= 0) {
      showError('Enter the amount paid to the supplier.');
      return;
    }
    if (amt > paying.outstanding) {
      showError(`Only ${formatRWF(paying.outstanding)} is still owed on this purchase.`);
      return;
    }
    const supplier = paying.purchase.supplier || 'Supplier';
    try {
      setIsSubmittingPay(true);
      await addCashOut(activeSme.id, {
        amount: amt,
        category: SUPPLIER_SETTLEMENT,
        description: `Payment to ${supplier}${paying.purchase.invoiceRef ? ` — ${paying.purchase.invoiceRef}` : ''}`,
        paymentMethod: payMethod,
        date: payDate,
        metadata: {
          purchaseId: paying.purchaseId,
          payee: supplier,
          invoiceRef: paying.purchase.invoiceRef || undefined,
          voucherRef: payRef.trim() || undefined
        }
      });
    } catch (err) {
      showError(errorText(err, 'Failed to record the payment. Nothing was saved.'));
      return;
    } finally {
      setIsSubmittingPay(false);
    }
    const left = paying.outstanding - amt;
    showToast(left > 0 ? `${formatRWF(amt)} paid to ${supplier}. ${formatRWF(left)} still owed.` : `${supplier} is now paid in full for this purchase.`);
    setPaying(null);
  };

  // ==========================================
  // TAB 4: MERGED CASH OUT & EXPENSES STATE
  // ==========================================
  const [cashOutMode, setCashOutMode] = useState<'single' | 'batch'>('single');

  // Single Entry Form
  const [cashOutAmount, setCashOutAmount] = useState('');
  const [cashOutCategory, setCashOutCategory] = useState('Utilities');
  const [cashOutDescription, setCashOutDescription] = useState('');
  const [cashOutPaymentMethod, setCashOutPaymentMethod] = useState('Cash');
  const [cashOutDate, setCashOutDate] = useState(() => toLocalInputDate());
  const [cashOutVoucherRef, setCashOutVoucherRef] = useState('');
  const [cashOutApproval, setCashOutApproval] = useState('');
  const [cashOutNotes, setCashOutNotes] = useState('');

  // Batch Lines Form (Multi-Expense / Multi-Cashout)
  const [cashOutBatchLines, setCashOutBatchLines] = useState([
    { id: '1', description: '', category: 'Utilities', amount: 0, paymentMethod: 'Cash' },
    { id: '2', description: '', category: 'Rent', amount: 0, paymentMethod: 'Cash' }
  ]);

  const handleAddBatchLine = () => {
    setCashOutBatchLines(prev => [
      ...prev,
      { id: Date.now().toString(), description: '', category: 'Utilities', amount: 0, paymentMethod: 'Cash' }
    ]);
  };

  const handleDeleteBatchLine = (id: string) => {
    if (cashOutBatchLines.length <= 1) return;
    setCashOutBatchLines(prev => prev.filter(item => item.id !== id));
  };

  const handleBatchLineChange = (id: string, field: string, value: any) => {
    setCashOutBatchLines(prev => prev.map(item => {
      if (item.id === id) {
        return { ...item, [field]: value };
      }
      return item;
    }));
  };

  const batchTotal = cashOutBatchLines.reduce((sum, item) => sum + Number(item.amount || 0), 0);

  const [isSubmittingCashOut, setIsSubmittingCashOut] = useState(false);

  // Asset purchase → also register the item in Machinery & Equipment (feeds the balance sheet).
  const equipmentCategoryOptions = template.equipmentCategories.length ? template.equipmentCategories : Object.keys(DEFAULT_USEFUL_LIFE);
  const [assetAddToRegister, setAssetAddToRegister] = useState(true);
  const [assetName, setAssetName] = useState('');
  const [assetCategory, setAssetCategory] = useState(() => equipmentCategoryOptions[0] || 'Other Assets');
  const [assetLifeYears, setAssetLifeYears] = useState(() => String(suggestedLife(equipmentCategoryOptions[0])));

  /** Adds the bought item to the equipment list saved on the business profile. */
  const registerPurchasedAsset = async (item: {
    name: string;
    category: string;
    value: number;
    acquiredOn: string;
    usefulLifeYears: number;
    description?: string;
  }) => {
    const res = await apiRequest('/business/me');
    const current = res?.data?.business?.operational?.equipments;
    const equipments = Array.isArray(current) ? current : [];
    await apiRequest('/business/profile', {
      method: 'PUT',
      body: JSON.stringify({
        operational: {
          equipments: [
            ...equipments,
            {
              id: `eq_${Date.now()}`,
              name: item.name,
              category: item.category,
              description: item.description || '',
              utilisation: '',
              value: item.value,
              condition: 'Operational (Good)',
              acquiredOn: item.acquiredOn,
              usefulLifeYears: item.usefulLifeYears,
              source: 'Asset purchase cash-out'
            }
          ]
        }
      })
    });
    await refreshBusinessData();
  };

  // Machine / equipment maintenance → linked to one registered machine.
  const equipmentForMaintenance = registeredEquipment(activeSme);
  const [maintEquipmentId, setMaintEquipmentId] = useState('');
  const [maintWork, setMaintWork] = useState('');
  const [maintProvider, setMaintProvider] = useState('');
  const [maintNextDate, setMaintNextDate] = useState('');
  const isMaintenanceCashOut = cashOutCategory === MAINTENANCE_CATEGORY;
  // Any other running cost (fuel, insurance, tyres…) can be charged to one registered asset.
  const [runAssetId, setRunAssetId] = useState('');
  const [costLink, setCostLink] = useState<ProjectLink | null>(null);
  const costLinkedProject = costLink ? openProjects.find((p) => p.id === costLink.projectId) : undefined;
  const isExpenseCategory =
    CASH_OUT_CATEGORIES.find((c) => c.value === cashOutCategory)?.group === 'expense' || sectorExpenseCategories.includes(cashOutCategory);

  const pickMaintenanceEquipment = (id: string) => {
    setMaintEquipmentId(id);
    const eq = equipmentForMaintenance.find((item) => item.id === id);
    if (eq && (!cashOutDescription.trim() || cashOutDescription.startsWith('Maintenance — '))) {
      setCashOutDescription(`Maintenance — ${eq.name}`);
    }
  };

  // Extra cost on a purchase (transport, security…): opened from a purchase row, category locked.
  const extraCosts = extraCostsByPurchase(activeSme);
  const [costPurchaseId, setCostPurchaseId] = useState('');
  const [costType, setCostType] = useState(PURCHASE_COST_TYPES[0]);
  const costPurchase = costPurchaseId ? (activeSme.purchases || []).find((p) => String(p.id) === costPurchaseId) : undefined;
  const isExtraCostCashOut = cashOutCategory === PURCHASE_EXTRA_COST;
  // Landed cost: add bring-in costs to the products' cost price instead of expensing them now.
  const [costToStock, setCostToStock] = useState(true);
  const landedPlan =
    isExtraCostCashOut && costPurchase && costToStock && Number(cashOutAmount) > 0
      ? planLandedCost(costPurchase, Number(cashOutAmount), products || [])
      : null;

  const costLabel = (type: string, p?: { supplier?: string; invoiceRef?: string }) =>
    `${type} — ${p?.supplier || 'purchase'}${p?.invoiceRef ? ` (${p.invoiceRef})` : ''}`;

  const startExtraCost = (purchaseId: string) => {
    const p = (activeSme.purchases || []).find((x) => String(x.id) === purchaseId);
    if (!p) return;
    setCostPurchaseId(purchaseId);
    setCostType(PURCHASE_COST_TYPES[0]);
    setCostToStock(STOCK_COST_TYPES.has(PURCHASE_COST_TYPES[0]));
    setCashOutMode('single');
    setCashOutCategory(PURCHASE_EXTRA_COST);
    setCashOutAmount('');
    setCashOutDescription(costLabel(PURCHASE_COST_TYPES[0], p));
    handleSelectTab('cash_out');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    document.querySelector('main')?.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const cancelExtraCost = () => {
    setCostPurchaseId('');
    setCashOutCategory('Utilities');
    setCashOutDescription('');
  };

  const pickCashOutPurchase = (purchaseId: string) => {
    setCashOutPurchaseId(purchaseId);
    const bal = purchaseBalances.get(purchaseId);
    if (bal) {
      setCashOutAmount(String(bal.outstanding));
      setCashOutDescription(`Payment to ${bal.purchase.supplier || 'supplier'}${bal.purchase.invoiceRef ? ` — ${bal.purchase.invoiceRef}` : ''}`);
    }
  };

  const handleRecordSingleCashOut = async (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(cashOutAmount);
    if (!amt || amt <= 0) {
      showError('Please enter an amount greater than 0.');
      return;
    }
    if (!cashOutDescription.trim()) {
      showError('Please describe what the money was paid for.');
      return;
    }
    const maintEquipment = equipmentForMaintenance.find((item) => item.id === maintEquipmentId);
    const runAsset = isExpenseCategory && !isMaintenanceCashOut && !isExtraCostCashOut
      ? equipmentForMaintenance.find((item) => item.id === runAssetId)
      : undefined;
    if (isExtraCostCashOut && !costPurchase) {
      showError('Open this from a purchase: use "Add cost" on the purchase in the activities list.');
      return;
    }
    const linkPurchase = cashOutCategory === SUPPLIER_SETTLEMENT ? linkedCashOutPurchase : undefined;
    if (linkPurchase && amt > linkPurchase.outstanding) {
      showError(`Only ${formatRWF(linkPurchase.outstanding)} is still owed on this purchase.`);
      return;
    }
    if (isMaintenanceCashOut) {
      if (!maintEquipment) {
        showError('Choose the machine or equipment that was serviced.');
        return;
      }
      if (!maintWork.trim()) {
        showError('Describe the maintenance work that was done.');
        return;
      }
    }

    try {
      setIsSubmittingCashOut(true);
      await addCashOut(activeSme.id, {
        amount: amt,
        category: cashOutCategory,
        description: cashOutDescription.trim(),
        paymentMethod: cashOutPaymentMethod,
        date: cashOutDate,
        notes: cashOutNotes.trim() || undefined,
        link: isExpenseCategory && !isExtraCostCashOut && costLink ? costLink : undefined,
        metadata: {
          voucherRef: cashOutVoucherRef.trim() || undefined,
          approvedBy: cashOutApproval.trim() || undefined,
          ...(isExtraCostCashOut && costPurchase
            ? {
                purchaseId: String(costPurchase.id),
                costType,
                ...(landedPlan && landedPlan.capitalized > 0
                  ? {
                      capitalize: true,
                      capitalizedAmount: landedPlan.capitalized,
                      landedCost: landedPlan.lines.map((l) => ({ productId: l.productId, name: l.name, added: l.share, from: l.currentCost, to: l.newCost }))
                    }
                  : {}),
                payee: costPurchase.supplier || undefined,
                invoiceRef: costPurchase.invoiceRef || undefined
              }
            : {}),
          ...(linkPurchase
            ? { purchaseId: linkPurchase.purchaseId, payee: linkPurchase.purchase.supplier || undefined, invoiceRef: linkPurchase.purchase.invoiceRef || undefined }
            : {}),
          ...(runAsset ? { assetId: runAsset.id, assetName: runAsset.name } : {}),
          ...(isExpenseCategory && !isExtraCostCashOut && costLinkedProject
            ? { projectName: cleanProjectName(costLinkedProject.name) }
            : {}),
          ...(isMaintenanceCashOut && maintEquipment
            ? {
                equipmentId: maintEquipment.id,
                equipmentName: maintEquipment.name,
                maintenanceWork: maintWork.trim(),
                serviceProvider: maintProvider.trim() || undefined,
                nextServiceDate: maintNextDate || undefined
              }
            : {})
        }
      });
    } catch (err) {
      showError(errorText(err, 'Failed to save cash out. Nothing was recorded.'));
      return;
    } finally {
      setIsSubmittingCashOut(false);
    }

    if (cashOutCategory === 'Asset Purchase' && assetAddToRegister) {
      const name = assetName.trim() || cashOutDescription.trim();
      try {
        await registerPurchasedAsset({
          name,
          category: assetCategory,
          value: amt,
          acquiredOn: cashOutDate,
          usefulLifeYears: Number(assetLifeYears) || suggestedLife(assetCategory),
          description: cashOutNotes.trim() || undefined
        });
        showToast(`Payment recorded and "${name}" added to Machinery & Equipment.`);
      } catch (err) {
        showError(errorText(err, `Payment recorded, but "${name}" could not be added to Machinery & Equipment. Add it in Business Profile.`));
      }
      setAssetName('');
    } else if (isExtraCostCashOut && costPurchase) {
      const before = extraCosts.get(String(costPurchase.id))?.total || 0;
      if (landedPlan && landedPlan.lines.length > 0) {
        const failed: string[] = [];
        for (const line of landedPlan.lines) {
          try {
            await updateProduct(line.productId, { costPrice: line.newCost });
          } catch {
            failed.push(line.name);
          }
        }
        if (failed.length) {
          showError(`Cost recorded, but the cost price of ${failed.join(', ')} could not be updated. Update it in the product list.`);
        }
      }
      showToast(
        `${costType} of ${formatRWF(amt)} added to the purchase from ${costPurchase.supplier || 'supplier'}. Total cost now ${formatRWF(
          Number(costPurchase.totalAmount || 0) + before + amt
        )}.`
      );
      setCostPurchaseId('');
      setCashOutCategory('Utilities');
    } else if (linkPurchase) {
      const left = linkPurchase.outstanding - amt;
      showToast(
        left > 0
          ? `${formatRWF(amt)} paid to ${linkPurchase.purchase.supplier || 'the supplier'}. ${formatRWF(left)} still owed.`
          : `${linkPurchase.purchase.supplier || 'The supplier'} is now paid in full for this purchase.`
      );
      setCashOutPurchaseId('');
    } else if (isMaintenanceCashOut && maintEquipment) {
      showToast(`Maintenance of ${formatRWF(amt)} recorded for "${maintEquipment.name}". See it in Business Profile → Machinery & Equipment.`);
      setMaintEquipmentId('');
      setMaintWork('');
      setMaintProvider('');
      setMaintNextDate('');
    } else {
      showToast(`Cash Outflow / Expense of ${formatRWF(amt)} for "${cashOutDescription}" recorded${runAsset ? ` and charged to "${runAsset.name}"` : ''}!`);
    }
    setRunAssetId('');
    if (costLink) projectsState.reload();
    setCostLink(null);
    sendDesktopNotification('Expense Voucher Recorded', `Expense of ${formatRWF(amt)} for "${cashOutDescription}" logged.`);

    // Reset all single cash out form fields
    setCashOutAmount('');
    setCashOutDescription('');
    setCashOutVoucherRef('');
    setCashOutApproval('');
    setCashOutNotes('');
  };

  const handleRecordBatchCashOut = async (e: React.FormEvent) => {
    e.preventDefault();
    const validLines = cashOutBatchLines.filter(item => item.description.trim() && Number(item.amount) > 0);
    if (validLines.length === 0) {
      showError('Please enter at least one line with a description and an amount.');
      return;
    }

    // Save one line at a time so a failure tells the user exactly which lines were saved.
    setIsSubmittingCashOut(true);
    const savedIds: string[] = [];
    try {
      for (const item of validLines) {
        await addCashOut(activeSme.id, {
          amount: Number(item.amount),
          category: item.category,
          description: item.description.trim(),
          paymentMethod: item.paymentMethod,
          date: cashOutDate
        });
        savedIds.push(item.id);
      }
    } catch (err) {
      // Keep only the unsaved lines on screen so the user can retry them.
      setCashOutBatchLines(prev => prev.filter(line => !savedIds.includes(line.id)));
      showError(`${savedIds.length} of ${validLines.length} lines saved. ${errorText(err, 'The rest failed')} — the unsaved lines are still in the form.`);
      return;
    } finally {
      setIsSubmittingCashOut(false);
    }

    showToast(`Recorded ${validLines.length} cashout / expense item(s) totaling ${formatRWF(batchTotal)}!`);
    sendDesktopNotification('Batch Expenses Logged', `Recorded ${validLines.length} expense items totaling ${formatRWF(batchTotal)}.`);

    setCashOutBatchLines([
      { id: '1', description: '', category: 'Utilities', amount: 0, paymentMethod: 'Cash' },
      { id: '2', description: '', category: 'Rent', amount: 0, paymentMethod: 'Cash' }
    ]);
  };

  // ==========================================
  // TAB 5: OTHER ACTIVITIES STATE
  // ==========================================
  const [otherTitle, setOtherTitle] = useState('');
  const [otherCategory, setOtherCategory] = useState('Milestone');
  const [otherStatus, setOtherStatus] = useState<'Planned' | 'In Progress' | 'Completed' | 'On Hold'>('Completed');
  const [otherDate, setOtherDate] = useState(() => toLocalInputDate());
  const [otherMoneyInvolved, setOtherMoneyInvolved] = useState(false);
  const [otherAmount, setOtherAmount] = useState('');
  const [otherPaymentStatus, setOtherPaymentStatus] = useState<'Completed' | 'Pending' | 'Partial' | 'N/A'>('Completed');
  const [otherPaymentMethod, setOtherPaymentMethod] = useState('Cash');
  const [otherDescription, setOtherDescription] = useState('');

  const [isSubmittingOther, setIsSubmittingOther] = useState(false);

  const handleRecordOtherActivity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!otherTitle.trim()) {
      showError('Please enter a title for the activity.');
      return;
    }

    const amt = Number(otherAmount) || 0;

    try {
      setIsSubmittingOther(true);
      await addOtherActivity(activeSme.id, {
      title: otherTitle.trim(),
      description: otherDescription.trim() || undefined,
      date: otherDate,
      status: otherStatus,
      moneyInvolved: amt > 0,
      amount: amt > 0 ? amt : undefined,
      paymentStatus: amt > 0 ? otherPaymentStatus : 'N/A',
      paymentMethod: amt > 0 ? otherPaymentMethod : undefined,
      category: otherCategory.trim() || 'Milestone'
      });
    } catch (err) {
      showError(errorText(err, 'Failed to save activity. Nothing was recorded.'));
      return;
    } finally {
      setIsSubmittingOther(false);
    }

    showToast(`Business Activity "${otherTitle}" recorded successfully!`);
    sendDesktopNotification('Activity Logged', `Milestone / Activity "${otherTitle}" logged.`);

    // Reset all other activities fields
    setOtherTitle('');
    setOtherCategory('Milestone');
    setOtherDescription('');
    setOtherMoneyInvolved(false);
    setOtherAmount('');
    setOtherStatus('Completed');
    setOtherPaymentStatus('Completed');
    setOtherPaymentMethod('Cash');
  };


  // ==========================================
  // UNIFIED ACTIVITIES LEDGER & FILTERING
  // ==========================================
  const [ledgerFilter, setLedgerFilter] = useState<'all' | 'unpaid' | 'unpaid_purchases' | 'sales' | 'purchases' | 'cash_in' | 'cash_out' | 'other'>('all');
  const [searchTerm, setSearchTerm] = useState('');
  // Purchase whose cost breakdown (extra costs + unit cost) is open in the ledger.
  const [openCostId, setOpenCostId] = useState<string | null>(null);

  // Normalize all activities into a unified timeline
  const salesList = (activeSme.sales || []).map(s => ({
    id: `sale-${s.id}`,
    originalId: s.id,
    type: 'sales' as const,
    typeLabel: 'Sale',
    title: s.details ? saleHeadline(s) : s.product || 'Sale Transaction',
    party: s.customer,
    contact: s.customerContact,
    reference: s.invoiceNumber,
    memo:
      [saleDetailPairs(s.details).map((d) => `${d.label}: ${d.value}`).join(' | '), s.notes].filter(Boolean).join(' | ') ||
      undefined,
    paymentMethod: s.paymentMethod,
    category: s.status || 'Completed',
    date: s.date,
    amount: s.total,
    isPositive: true,
    status: s.status,
    raw: s
  }));

  const purchasesList = (activeSme.purchases || []).map(p => ({
    id: `purch-${p.id}`,
    originalId: p.id,
    type: 'purchases' as const,
    typeLabel: 'Purchase / Restock',
    title: p.items && p.items.length > 0 ? `${p.items[0].productName}${p.items.length > 1 ? ` (+${p.items.length - 1} more)` : ''}` : 'Stock Purchase',
    party: p.supplier,
    contact: undefined as string | undefined,
    reference: p.invoiceRef,
    memo: p.notes,
    paymentMethod: p.paymentMethod,
    category: p.invoiceRef ? `Invoice: ${p.invoiceRef}` : 'Supplier Restock',
    date: p.date,
    amount: p.totalAmount,
    isPositive: false,
    status: p.status,
    raw: p
  }));

  // Merged Cash Out List (incorporating direct cashouts + historical expenses)
  const legacyExpensesList = (activeSme.expenses || []).map(e => ({
    id: `exp-${e.id}`,
    originalId: e.id,
    type: 'cash_out' as const,
    typeLabel: 'Cash Out / Expense',
    title: e.description,
    party: e.category,
    contact: undefined as string | undefined,
    reference: undefined as string | undefined,
    memo: undefined as string | undefined,
    paymentMethod: undefined as string | undefined,
    category: e.category,
    date: e.date,
    amount: e.amount,
    isPositive: false,
    status: 'Completed',
    raw: e
  }));

  const directCashOutsList = (activeSme.cashOuts || []).map(c => ({
    id: `cashout-${c.id}`,
    originalId: c.id,
    type: 'cash_out' as const,
    typeLabel: 'Cash Outflow',
    title: c.description,
    party: c.category,
    contact: undefined as string | undefined,
    reference: undefined as string | undefined,
    memo: c.notes,
    paymentMethod: c.paymentMethod,
    category: c.paymentMethod,
    date: c.date,
    amount: c.amount,
    isPositive: false,
    status: 'Completed',
    raw: c
  }));

  const cashOutsCombined = [...directCashOutsList, ...legacyExpensesList];

  const cashInsList = (activeSme.cashIns || []).map(c => ({
    id: `cashin-${c.id}`,
    originalId: c.id,
    type: 'cash_in' as const,
    typeLabel: 'Cash Inflow',
    title: c.reason,
    party: c.source,
    contact: undefined as string | undefined,
    reference: undefined as string | undefined,
    memo: c.notes,
    paymentMethod: c.paymentMethod,
    category: c.category || c.paymentMethod,
    date: c.date,
    amount: c.amount,
    isPositive: true,
    status: 'Completed',
    raw: c
  }));

  const otherList = (activeSme.otherActivities || []).map(a => ({
    id: `other-${a.id}`,
    originalId: a.id,
    type: 'other' as const,
    typeLabel: 'Milestone / Event',
    title: a.title,
    party: a.category || 'Milestone',
    contact: undefined as string | undefined,
    reference: undefined as string | undefined,
    memo: a.description,
    paymentMethod: undefined as string | undefined,
    category: a.description || a.status || 'General Activity',
    date: a.date,
    amount: a.amount || 0,
    isPositive: true,
    status: a.status || 'Completed',
    raw: a
  }));

  const allActivities = [
    ...salesList,
    ...purchasesList,
    ...cashInsList,
    ...cashOutsCombined,
    ...otherList
  ];

  const filteredActivities = allActivities.filter(item => {
    const matchesTab =
      ledgerFilter === 'all' ||
      (ledgerFilter === 'unpaid'
        ? item.type === 'sales' && (creditBalances.get(String(item.originalId))?.outstanding || 0) > 0
        : ledgerFilter === 'unpaid_purchases'
        ? item.type === 'purchases' && (purchaseBalances.get(String(item.originalId))?.outstanding || 0) > 0
        : item.type === ledgerFilter);
    const matchesSearch =
      item.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.party.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.category.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesTab && matchesSearch;
  });

  // Newest first by default; the user can switch to oldest first.
  const [ledgerOrder, setLedgerOrder] = useState<'newest' | 'oldest'>('newest');
  const activityTime = (item: (typeof allActivities)[number]) => {
    const raw = item.raw as { createdAt?: string; date?: string } | undefined;
    const t = new Date(item.date || raw?.date || '').getTime();
    return Number.isNaN(t) ? 0 : t;
  };
  const activityStamp = (item: (typeof allActivities)[number]) => {
    const raw = item.raw as { createdAt?: string } | undefined;
    const t = raw?.createdAt ? new Date(raw.createdAt).getTime() : 0;
    return Number.isNaN(t) ? 0 : t;
  };
  const sortedActivities = filteredActivities
    .map((item, index) => ({ item, index }))
    .sort((a, b) => {
      const diff = activityTime(b.item) - activityTime(a.item) || activityStamp(b.item) - activityStamp(a.item) || a.index - b.index;
      return ledgerOrder === 'newest' ? diff : -diff;
    })
    .map(({ item }) => item);

  // Calculate totals
  const totalInflow = salesList.reduce((sum, s) => sum + s.amount, 0) + cashInsList.reduce((sum, c) => sum + c.amount, 0);
  const totalOutflow = purchasesList.reduce((sum, p) => sum + p.amount, 0) + cashOutsCombined.reduce((sum, c) => sum + c.amount, 0);
  const netOperatingCashflow = totalInflow - totalOutflow;

  const tabsConfig = [
    { id: 'sales' as ActivityTab, label: template.journals.sales.label, plain: 'Sales', icon: <ShoppingBag className="w-4 h-4" />, count: salesList.length, color: 'text-emerald-600' },
    { id: 'purchases' as ActivityTab, label: template.journals.purchases.label, plain: 'Purchases', icon: <Truck className="w-4 h-4" />, count: purchasesList.length, color: 'text-brand' },
    { id: 'cash_in' as ActivityTab, label: template.journals.cash_in.label, plain: 'Cash in', icon: <ArrowDownLeft className="w-4 h-4" />, count: cashInsList.length, color: 'text-teal-600' },
    { id: 'cash_out' as ActivityTab, label: template.journals.cash_out.label, plain: 'Cash out', icon: <ArrowUpRight className="w-4 h-4" />, count: cashOutsCombined.length, color: 'text-amber-600' },
    { id: 'projects' as ActivityTab, label: 'Projects & Milestones', plain: 'Projects', icon: <Briefcase className="w-4 h-4" />, count: openProjects.length, color: 'text-indigo-600' },
    { id: 'other' as ActivityTab, label: template.journals.other.label, plain: 'General journal', icon: <NotebookPen className="w-4 h-4" />, count: otherList.length, color: 'text-purple-600' }
  ].filter((tab) => tab.id === 'projects' || template.journals[tab.id as Exclude<ActivityTab, 'projects'>]?.enabled !== false || tab.id === activeTab);

  /** The everyday word under a sector-specific journal name, e.g. "Harvest Sales" → "Sales". Hidden when the name already says it. */
  const plainName = (tab: { label: string; plain: string }) => {
    const first = tab.plain.split(' ')[0].toLowerCase();
    return tab.label.toLowerCase().includes(first) ? null : tab.plain;
  };

  const handleDeleteActivity = (item: typeof allActivities[0]) => {
    if (!window.confirm(`Delete activity record "${item.title}"?`)) return;
    if (item.id.startsWith('sale-')) {
      deleteSale(activeSme.id, item.originalId);
    } else if (item.id.startsWith('purch-')) {
      deletePurchase(activeSme.id, item.originalId);
    } else if (item.id.startsWith('exp-')) {
      deleteExpense(activeSme.id, item.originalId as number);
    } else if (item.id.startsWith('cashin-')) {
      deleteCashIn(activeSme.id, item.originalId);
    } else if (item.id.startsWith('cashout-')) {
      deleteCashOut(activeSme.id, item.originalId);
    } else if (item.id.startsWith('other-')) {
      deleteOtherActivity(activeSme.id, item.originalId);
    }
    showToast('Activity record removed.');
  };

  // Payment method & status: shown at the bottom of each journal form, next to the total,
  // after the who/what details have been entered.
  const renderTransactionPanel = () => (
    <div className="ebm-form" data-title="Transaction">
      <div>
        <label className="accounting-label">Activity Journal</label>
        {/* Read-only: the journal is chosen with the tabs above. */}
        <div
          className="accounting-input flex w-full items-center !bg-surface font-semibold text-ink"
          aria-readonly="true"
          title="Change the journal with the tabs above"
        >
          {tabsConfig.find((tab) => tab.id === activeTab)?.label}
          {(() => {
            const current = tabsConfig.find((tab) => tab.id === activeTab);
            return current && plainName(current) ? <span className="ml-1.5 font-normal text-slate-500">({plainName(current)})</span> : null;
          })()}
        </div>
      </div>

      {activeTab === 'other' && !(Number(otherAmount) > 0) ? (
        <div>
          <label className="accounting-label">Payment</label>
          <div className="accounting-input w-full flex items-center text-xs font-semibold bg-slate-50 text-slate-600">
            Not applicable — no amount entered
          </div>
        </div>
      ) : (
        <>
          <div>
            <label className="accounting-label">Payment Method</label>
            <select
              value={
                activeTab === 'sales'
                  ? salePaymentMethod
                  : activeTab === 'purchases'
                  ? purchasePaymentMethod
                  : activeTab === 'cash_in'
                  ? cashInPaymentMethod
                  : activeTab === 'other'
                  ? otherPaymentMethod
                  : cashOutPaymentMethod
              }
              onChange={(e) => {
                const val = e.target.value;
                if (activeTab === 'sales') setSalePaymentMethod(val);
                else if (activeTab === 'purchases') setPurchasePaymentMethod(val);
                else if (activeTab === 'cash_in') setCashInPaymentMethod(val);
                else if (activeTab === 'other') setOtherPaymentMethod(val);
                else setCashOutPaymentMethod(val);
              }}
              className="accounting-select w-full"
            >
              <option value="Cash">Cash (Immediate Payment)</option>
              <option value="Mobile Money">Mobile Money (MTN / Airtel MoMo)</option>
              <option value="Bank Transfer">Bank Wire Transfer</option>
              {activeTab !== 'other' && <option value="Credit / Receivable">Trade Credit (Receivable / Payable)</option>}
              <option value="Cheque">Bank Cheque</option>
            </select>
          </div>

          <div>
            <label className="accounting-label">Payment Status</label>
            {activeTab === 'other' ? (
              // General journal: the amount is entered above, so say how much of it was paid.
              <select
                value={otherPaymentStatus === 'N/A' ? 'Completed' : otherPaymentStatus}
                onChange={(e) => setOtherPaymentStatus(e.target.value as 'Completed' | 'Pending' | 'Partial')}
                className="accounting-select w-full"
              >
                <option value="Completed">Fully paid</option>
                <option value="Partial">Partially paid</option>
                <option value="Pending">Not paid yet</option>
              </select>
            ) : (
              (() => {
                const method = activeTab === 'sales' ? salePaymentMethod : activeTab === 'purchases' ? purchasePaymentMethod : activeTab === 'cash_in' ? cashInPaymentMethod : cashOutPaymentMethod;
                const onCredit = (activeTab === 'sales' || activeTab === 'purchases') && isCreditPayment(method);
                return (
                  <div className={`accounting-input w-full flex items-center gap-2 text-xs font-semibold ${onCredit ? 'bg-amber-50 text-amber-800 border-amber-200' : 'bg-emerald-50 text-emerald-800 border-emerald-200'}`}>
                    {onCredit
                      ? activeTab === 'sales' ? 'On credit — customer still owes this' : 'On credit — you still owe the supplier'
                      : 'Paid now'}
                  </div>
                );
              })()
            )}
          </div>
        </>
      )}
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {toastMessage && (
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
          role={toastMessage.type === 'error' ? 'alert' : 'status'}
          className={`fixed right-6 top-6 z-[90] flex items-center space-x-2 border px-4 py-3 text-sm text-white shadow-modal ${
            toastMessage.type === 'error' ? 'bg-rose-700 border-rose-500' : 'bg-emerald-700 border-emerald-500'
          }`}
        >
          {toastMessage.type === 'error' ? <AlertCircle className="w-4 h-4 text-rose-200" /> : <CheckCircle className="w-4 h-4 text-emerald-200" />}
          <span className="font-medium">{toastMessage.text}</span>
        </motion.div>
      )}

      {/* ========================================================================= */}
      {/* 1. TOP ATTENTION NOTIFICATION BANNER (Functional Desktop Notifications) */}
      {/* ========================================================================= */}
      {showAttentionBanner && notificationPermission !== 'granted' && (
        <div className="flex items-center justify-between border border-warning bg-warning px-3.5 py-2 text-white sm:px-4">
          <div
            onClick={handleEnableNotifications}
            className="flex items-center gap-2 sm:gap-2.5 text-xs sm:text-sm font-semibold cursor-pointer hover:opacity-95 select-none transition-opacity"
            title="Click to allow desktop notifications"
          >
            <Bell className="w-4 h-4 shrink-0 text-white animate-pulse" />
            <span className="font-bold">Attention!</span>
            <span>Click to allow displaying of desktop notifications.</span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleEnableNotifications();
              }}
              className="ml-1 border border-white/40 bg-white/20 px-2.5 py-0.5 text-xs font-bold text-white transition-colors hover:bg-white/30 sm:ml-2"
            >
              Allow Notifications
            </button>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowAttentionBanner(false)}
              className="rounded-full p-1 text-white/80 hover:bg-white/20 hover:text-white transition-colors cursor-pointer"
              aria-label="Dismiss banner"
              title="Dismiss notification prompt"
            >
              <X className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setShowLedgerView(!showLedgerView)}
              title="Toggle Ledger Journal"
              className="hidden h-7 w-7 items-center justify-center bg-brand text-white transition-colors hover:bg-brand-hover sm:flex"
            >
              <Users className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 2. MAIN ACCOUNTING BOOKS & JOURNAL ENTRY CARD (Folder Tab Design) */}
      {/* ========================================================================= */}
      <div className="relative">
        {/* MAIN CARD — cell panel */}
        <div className="cell-panel relative z-0 p-5 sm:p-7">
          {/* Title bar + journal tab cells */}
          {(() => {
            const isSaving =
              (activeTab === 'sales' && isSubmittingSale) ||
              (activeTab === 'purchases' && isSubmittingPurchase) ||
              (activeTab === 'cash_in' && isSubmittingCashIn) ||
              (activeTab === 'cash_out' && isSubmittingCashOut) ||
              (activeTab === 'other' && isSubmittingOther);
            const activeTabConfig = tabsConfig.find((t) => t.id === activeTab);
            return (
              <div className="-mx-5 -mt-5 mb-6 sm:-mx-7 sm:-mt-7">
                {/* Title bar */}
                <div className="flex flex-col items-stretch bg-brand-strong text-white lg:flex-row">
                  <div className="flex flex-1 items-center gap-3 px-5 py-4">
                    <BackToQuickActions />
                    <span className="flex size-10 shrink-0 items-center justify-center bg-white/15 [&_svg]:size-5">{activeTabConfig?.icon}</span>
                    <div className="min-w-0">
                      <h2 className="truncate text-lg font-bold !text-white sm:text-xl">
                        New {activeTabConfig?.label} entry
                        {activeTabConfig && plainName(activeTabConfig) && (
                          <span className="ml-1.5 text-base font-medium text-white/75">({plainName(activeTabConfig)})</span>
                        )}
                      </h2>
                      <p className="min-h-5 truncate text-sm text-white/80">
                        {activeTab === 'sales' && 'Record a sale or customer invoice'}
                        {activeTab === 'purchases' && 'Record a purchase or stock intake'}
                        {activeTab === 'cash_in' && 'Record money received or a capital receipt'}
                        {activeTab === 'cash_out' && 'Record money paid out or an expense voucher'}
                        {activeTab === 'other' && 'Record a milestone or general activity'}
                        {activeTab === 'projects' && 'Track client projects, budgets and milestones'}
                      </p>
                    </div>
                  </div>
                  <div className="grid grid-cols-3">
                    <button
                      type="button"
                      onClick={() => setShowLedgerView(!showLedgerView)}
                      className="cell-btn cell-btn-dark border-l border-white/40"
                    >
                      <FileText /> {showLedgerView ? 'Hide ledger' : 'Ledger'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsCreateModalOpen(true)}
                      className="cell-btn cell-btn-primary border-l border-white/40"
                    >
                      <Plus /> Product
                    </button>
                    <button
                      type="submit"
                      form={`activity-form-${activeTab}`}
                      disabled={isSaving}
                      className="cell-btn cell-btn-success border-l border-white/40 disabled:opacity-60"
                    >
                      <Check /> {isSaving ? 'Saving…' : 'Save entry'}
                    </button>
                  </div>
                </div>

                {/* Journal tabs: folder tabs on a grey track; the selected one is white and joins the form below */}
                <div role="tablist" aria-label="Journals" className="no-scrollbar flex gap-1.5 overflow-x-auto border-t border-white/15 bg-brand-strong px-2 pt-2 sm:px-3">
                  {tabsConfig.map((tab) => {
                    const isActive = activeTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        data-activity-tab={tab.id}
                        onClick={() => handleSelectTab(tab.id)}
                        className={`relative flex min-h-12 shrink-0 items-center gap-2 whitespace-nowrap rounded-t-lg border-2 border-b-0 px-3 text-sm transition sm:px-4 ${
                          isActive
                            ? 'z-10 border-white bg-white font-bold text-brand-strong shadow-[inset_0_4px_0_0_#2998d6]'
                            : 'border-transparent bg-white/10 font-semibold text-white/90 hover:bg-white/20 hover:text-white'
                        }`}
                      >
                        <span
                          className={`flex size-7 shrink-0 items-center justify-center rounded-md ${
                            isActive ? 'bg-brand text-white' : 'text-white/70'
                          }`}
                        >
                          {tab.icon}
                        </span>
                        <span className="flex flex-col items-start leading-tight">
                          {tab.label}
                          {plainName(tab) && (
                            <span className={`text-xs font-medium ${isActive ? 'text-brand' : 'text-white/60'}`}>{plainName(tab)}</span>
                          )}
                        </span>
                        <span
                          className={`min-w-[1.5rem] rounded px-1.5 py-0.5 text-center font-mono text-xs font-bold ${
                            isActive ? 'bg-brand text-white' : 'bg-white/15 text-white'
                          }`}
                        >
                          {tab.count}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })()}

        {/* ===================================================================== */}
        {/* TAB 1: SALES FORM (3-Column Accounting Grid) */}
        {/* ===================================================================== */}
        {tracksProjects && (
          <datalist id="project-options">
            {projectNameOptions.map((name) => (
              <option key={name} value={name} />
            ))}
          </datalist>
        )}
        {activeTab === 'sales' && (
          <form id="activity-form-sales" onSubmit={handleRecordSale} className="space-y-4">
            <ContactSearch noun={T.customer.toLowerCase()} contacts={savedCustomers} onPick={fillCustomer} />
            <div className="ebm-form" data-title="Customer details">
              {/* Column 1 */}
              <div className="space-y-3">
                <div>
                  <label className="accounting-label">
                    {T.customer} Name <span className="text-rose-600">*</span>
                  </label>
                  <input
                    type="text"
                    value={saleCustomer}
                    onChange={(e) => setSaleCustomer(e.target.value)}
                    placeholder="e.g. Akagera Canteen or Walk-in Buyer"
                    required
                    className="accounting-input w-full"
                  />
                </div>
                <div>
                  <label className="accounting-label">{T.customer} Type</label>
                  <select
                    value={saleCustomerSegment}
                    onChange={(e) => setSaleCustomerSegment(e.target.value)}
                    className="accounting-select w-full"
                  >
                    {template.customerSegments.map((seg) => (
                      <option key={seg.value} value={seg.value}>{seg.label}</option>
                    ))}
                    {saleCustomerSegment && !template.customerSegments.some((seg) => seg.value === saleCustomerSegment) && (
                      <option value={saleCustomerSegment}>{saleCustomerSegment}</option>
                    )}
                  </select>
                </div>
                <div>
                  <label className="accounting-label">{saleModelConfig(revenueModel)?.locationLabel || 'Delivery Location / City'} (Optional)</label>
                  <input
                    type="text"
                    value={saleDeliveryLocation}
                    onChange={(e) => setSaleDeliveryLocation(e.target.value)}
                    placeholder="e.g. Kigali Central or Musanze"
                    className="accounting-input w-full"
                  />
                </div>
              </div>

              {/* Column 2 */}
              <div className="space-y-3">
                <div>
                  <label className="accounting-label">Contact / Phone Number</label>
                  <input
                    type="text"
                    value={saleContact}
                    onChange={(e) => setSaleContact(e.target.value)}
                    placeholder="+250 788 000 000"
                    className="accounting-input w-full"
                  />
                </div>
                <div>
                  <label className="accounting-label">
                    Transaction Date <span className="text-rose-600">*</span>
                  </label>
                  <input
                    type="date"
                    value={saleDate}
                    onChange={(e) => setSaleDate(e.target.value)}
                    required
                    className="accounting-input w-full"
                  />
                </div>
              </div>

              {/* Column 3 */}
              <div className="space-y-3">
                <div>
                  <label className="accounting-label">Invoice / Receipt Reference</label>
                  <input
                    type="text"
                    value={saleInvoiceRef}
                    onChange={(e) => setSaleInvoiceRef(e.target.value)}
                    placeholder="e.g. INV-2026-081"
                    className="accounting-input w-full"
                  />
                </div>
                <div>
                  <label className="accounting-label">Tax ID / TIN (Optional)</label>
                  <input
                    type="text"
                    value={saleTin}
                    onChange={(e) => setSaleTin(e.target.value)}
                    placeholder="e.g. 100-294-882"
                    className="accounting-input w-full"
                  />
                </div>
              </div>
            </div>

            <SaleModelFields
              model={revenueModel}
              subType={subTypeKey}
              values={saleDetails}
              onChange={setSaleDetail}
              footer={saleDetailsFooter}
              assets={equipmentForMaintenance}
              suggestions={{ projectName: projectNameOptions }}
            />

            {/* Line Items Table: Accounting Ledger Grid */}
            <div className="ebm-items">
              <div className="flex items-center justify-between mb-2">
                <label className="accounting-label font-bold text-slate-800">
                  {T.products} {template.tracksStock ? '(stock is reduced automatically)' : ''} <span className="text-rose-600">*</span>
                </label>
                <button
                  type="button"
                  onClick={handleAddSaleItem}
                  className="text-xs font-semibold text-info hover:text-info-hover flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Line Item</span>
                </button>
              </div>

              <div className="ebm-table overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-100 text-body font-bold border-b border-slate-300 text-xs uppercase tracking-wider">
                      <th className="py-2 px-3 w-10 text-center">#</th>
                      <th className="py-2 px-3 min-w-[220px]">{saleCols.item}</th>
                      <th className="py-2 px-3 w-28">Unit</th>
                      <th className="py-2 px-3 w-36">{saleCols.price}</th>
                      <th className="py-2 px-3 w-28 text-center">{saleCols.quantity}</th>
                      <th className="py-2 px-3 w-36 text-right">Line Total (FRW)</th>
                      <th className="py-2 px-3 w-14 text-center">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line bg-white">
                    {saleItems.map((row, idx) => (
                      <tr key={row.id} className="hover:bg-slate-50/70">
                        <td className="py-2 px-3 text-center font-mono text-slate-400 font-bold">{idx + 1}</td>
                        <td className="py-2 px-2">
                          <div className="space-y-1">
                            <select
                              value={row.productId}
                              onChange={(e) => handleSaleItemChange(row.id, 'productId', e.target.value)}
                              className="accounting-select w-full !h-8 !min-h-8 text-xs"
                            >
                              <option value="">-- Select Master Product or Type Custom --</option>
                              {products.map((p) => (
                                <option key={p.id} value={p.id}>
                                  {template.tracksStock
                                    ? `${p.name} (${p.stockQuantity} ${p.unit} in stock${p.unitPrice > 0 ? ` - ${formatRWF(p.unitPrice)}` : ''})`
                                    : p.unitPrice > 0 ? `${p.name} (${formatRWF(p.unitPrice)} per ${p.unit})` : p.name}
                                </option>
                              ))}
                            </select>
                            {!row.productId && (
                              <input
                                type="text"
                                value={row.product}
                                onChange={(e) => handleSaleItemChange(row.id, 'product', e.target.value)}
                                placeholder="Or type custom item name..."
                                className="accounting-input w-full !h-7 !min-h-7 text-xs"
                              />
                            )}
                            {revenueModel === 'job_card' && (
                              <select
                                value={row.lineType || (row.productId ? 'part' : 'labour')}
                                onChange={(e) => handleSaleItemChange(row.id, 'lineType', e.target.value)}
                                aria-label="Line type"
                                className="accounting-select w-full !h-7 !min-h-7 text-xs"
                              >
                                {LINE_TYPES.map((t) => (
                                  <option key={t.value} value={t.value}>{t.label}</option>
                                ))}
                              </select>
                            )}
                            {revenueModel === 'exchange' && row.productId && (() => {
                              const cost = Number(products.find((p) => p.id === row.productId)?.costPrice || 0);
                              if (!cost) return null;
                              const spread = (Number(row.price || 0) - cost) * Number(row.quantity || 0);
                              return (
                                <p className={`text-xs ${spread >= 0 ? 'text-emerald-700' : 'text-rose-600'}`}>
                                  Bought at {formatRWF(cost)} · spread {formatRWF(spread)}
                                </p>
                              );
                            })()}
                          </div>
                        </td>
                        <td className="py-2 px-2">
                          <select
                            value={row.unit || 'pcs'}
                            onChange={(e) => handleSaleItemChange(row.id, 'unit', e.target.value)}
                            className="accounting-select w-full !h-8 !min-h-8 text-xs font-mono"
                          >
                            {unitOptions.map((u) => (
                              <option key={u.value} value={u.value}>
                                {u.label}
                              </option>
                            ))}
                            {row.unit && !unitOptions.some((u) => u.value === row.unit) && (
                              <option value={row.unit}>{row.unit}</option>
                            )}
                          </select>
                        </td>
                        <td className="py-2 px-2">
                          <input
                            type="number"
                            value={row.price || ''}
                            onChange={(e) => handleSaleItemChange(row.id, 'price', Number(e.target.value))}
                            placeholder="0"
                            className="accounting-input w-full !h-8 !min-h-8 text-xs font-mono text-right"
                          />
                        </td>
                        <td className="py-2 px-2">
                          <input
                            type="number"
                            min="0.1"
                            step="any"
                            value={row.quantity || ''}
                            onChange={(e) => handleSaleItemChange(row.id, 'quantity', Number(e.target.value))}
                            placeholder="1"
                            className="accounting-input w-full !h-8 !min-h-8 text-xs font-mono text-center"
                          />
                        </td>
                        <td className="py-2 px-3 text-right font-mono font-bold text-slate-800">
                          {formatRWF(Number(row.price || 0) * Number(row.quantity || 0))}
                        </td>
                        <td className="py-2 px-3 text-center">
                          <button
                            type="button"
                            onClick={() => handleDeleteSaleRow(row.id)}
                            disabled={saleItems.length <= 1}
                            className="p-1 text-slate-400 hover:text-rose-600 disabled:opacity-30 rounded transition cursor-pointer"
                            title="Delete row"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {revenueModel === 'job_card' && (
                <p className="mt-2 text-xs text-slate-600">
                  Labour {formatRWF(jobSubtotal('labour'))} · Parts {formatRWF(jobSubtotal('part'))}
                  {jobSubtotal('other') > 0 && <> · Other {formatRWF(jobSubtotal('other'))}</>}
                </p>
              )}
            </div>

            {/* Description / Ledger Memo Field */}
            <div className="ebm-form" data-title="Notes">
              <label className="accounting-label">Description / Transaction Memo</label>
              <textarea
                rows={2}
                value={saleNotes}
                onChange={(e) => setSaleNotes(e.target.value)}
                placeholder="Add audit notes, payment terms, or delivery voucher details..."
                className="accounting-textarea w-full"
              />
            </div>

            {renderTransactionPanel()}

            {/* Bottom Total & Actions Bar */}
            <div className="ebm-totalbar flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-500 uppercase font-semibold">Total Sale Amount:</span>
                <span className="text-lg font-bold font-mono text-emerald-700">{formatRWF(saleTotal)}</span>
              </div>

              <div className="flex items-center gap-2 self-end sm:self-auto">
                <button
                  type="submit"
                  disabled={isSubmittingSale}
                  className="accounting-btn-primary"
                >
                  <Check className="w-4 h-4" />
                  <span>{isSubmittingSale ? 'Saving...' : 'Save'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSaleCustomer('');
                    setSaleCustomerSegment(defaultSegment);
                    setSaleDeliveryLocation('');
                    setSaleContact('');
                    setSalePaymentMethod('Cash');
                    setSaleInvoiceRef('');
                    setSaleTin('');
                    setSaleNotes('');
                    setSaleItems([newSaleRow()]);
                    resetSaleDetails();
                  }}
                  className="accounting-btn-secondary"
                >
                  <X className="w-4 h-4" />
                  <span>Close</span>
                </button>
              </div>
            </div>
          </form>
        )}

        {/* ===================================================================== */}
        {/* TAB 2: PURCHASES FORM (3-Column Accounting Grid) */}
        {/* ===================================================================== */}
        {activeTab === 'purchases' && (
          <form id="activity-form-purchases" onSubmit={handleRecordPurchase} className="space-y-4">
            <ContactSearch
              noun={T.supplier.toLowerCase()}
              contacts={savedSuppliers}
              onPick={(c) => {
                setPurchaseSupplier(c.name);
                setPurchaseSupplierTin(c.tin || '');
                setPurchaseSupplierContact(c.phone || '');
              }}
            />
            <div className="ebm-form" data-title="Supplier details">
              {/* Column 1 */}
              <div className="space-y-3">
                <div>
                  <label className="accounting-label">
                    {T.supplier} Name <span className="text-rose-600">*</span>
                  </label>
                  <input
                    type="text"
                    value={purchaseSupplier}
                    onChange={(e) => setPurchaseSupplier(e.target.value)}
                    placeholder="e.g. Bakhresa Grain Millers Ltd"
                    required
                    className="accounting-input w-full"
                  />
                </div>
              </div>

              {/* Column 2 */}
              <div className="space-y-3">
                <div>
                  <label className="accounting-label">Supplier Invoice / PO Reference</label>
                  <input
                    type="text"
                    value={purchaseInvoiceRef}
                    onChange={(e) => setPurchaseInvoiceRef(e.target.value)}
                    placeholder="e.g. INV-2026-904"
                    className="accounting-input w-full"
                  />
                </div>
                <div>
                  <label className="accounting-label">
                    Purchase Date <span className="text-rose-600">*</span>
                  </label>
                  <input
                    type="date"
                    value={purchaseDate}
                    onChange={(e) => setPurchaseDate(e.target.value)}
                    required
                    className="accounting-input w-full"
                  />
                </div>
                <div>
                  <label className="accounting-label">Currency / Unit</label>
                  <input
                    type="text"
                    value="FRW (Rwandan Franc)"
                    readOnly
                    className="accounting-input w-full bg-slate-50"
                  />
                </div>
              </div>

              {/* Column 3 */}
              <div className="space-y-3">
                <div>
                  <label className="accounting-label">{T.supplier} TIN / Tax Number</label>
                  <input
                    type="text"
                    value={purchaseSupplierTin}
                    onChange={(e) => setPurchaseSupplierTin(e.target.value)}
                    placeholder="e.g. 102-394-118"
                    className="accounting-input w-full"
                  />
                </div>
                <div>
                  <label className="accounting-label">{T.supplier} Contact Number</label>
                  <input
                    type="text"
                    value={purchaseSupplierContact}
                    onChange={(e) => setPurchaseSupplierContact(e.target.value)}
                    placeholder="+250 788 000 000"
                    className="accounting-input w-full"
                  />
                </div>
                <div>
                  <label className="accounting-label">Received By / Inspector</label>
                  <input
                    type="text"
                    value={purchaseReceivedBy}
                    onChange={(e) => setPurchaseReceivedBy(e.target.value)}
                    placeholder={activeSme.ownerName || 'Procurement Officer'}
                    className="accounting-input w-full"
                  />
                </div>
                <div className="sm:col-span-2 lg:col-span-3">
                  <ProjectLinkPicker projects={openProjects} value={purchaseLink} onChange={setPurchaseLink} subject="these materials / goods" />
                </div>
              </div>
            </div>

            {/* Line Items Table: Accounting Ledger Grid */}
            <div className="ebm-items">
              <div className="flex items-center justify-between mb-2">
                <label className="accounting-label font-bold text-slate-800">
                  Purchased Goods & Stock Intake Lines <span className="text-rose-600">*</span>
                </label>
                <button
                  type="button"
                  onClick={handleAddPurchaseRow}
                  className="text-xs font-semibold text-info hover:text-info-hover flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Purchase Line</span>
                </button>
              </div>

              <div className="ebm-table overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-100 text-body font-bold border-b border-slate-300 text-xs uppercase tracking-wider">
                      <th className="py-2 px-3 w-10 text-center">#</th>
                      <th className="py-2 px-3 min-w-[220px]">Item Description / Catalog Product</th>
                      <th className="py-2 px-3 w-28">Unit</th>
                      <th className="py-2 px-3 w-36">Unit Cost Price (FRW)</th>
                      <th className="py-2 px-3 w-28 text-center">Quantity</th>
                      <th className="py-2 px-3 w-36 text-right">Line Total (FRW)</th>
                      <th className="py-2 px-3 w-14 text-center">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line bg-white">
                    {purchaseItems.map((row, idx) => (
                      <tr key={row.id} className="hover:bg-slate-50/70">
                        <td className="py-2 px-3 text-center font-mono text-slate-400 font-bold">{idx + 1}</td>
                        <td className="py-2 px-2">
                          <div className="space-y-1">
                            <select
                              value={row.productId}
                              onChange={(e) => handlePurchaseItemChange(row.id, 'productId', e.target.value)}
                              className="accounting-select w-full !h-8 !min-h-8 text-xs"
                            >
                              <option value="">-- Match Catalog Product or Enter Custom --</option>
                              {products.map((p) => (
                                <option key={p.id} value={p.id}>
                                  {p.name} ({p.stockQuantity} {p.unit} in stock)
                                </option>
                              ))}
                            </select>
                            {!row.productId && (
                              <input
                                type="text"
                                value={row.name}
                                onChange={(e) => handlePurchaseItemChange(row.id, 'name', e.target.value)}
                                placeholder="Type item description..."
                                className="accounting-input w-full !h-7 !min-h-7 text-xs"
                              />
                            )}
                          </div>
                        </td>
                        <td className="py-2 px-2">
                          <select
                            value={row.unit || 'pcs'}
                            onChange={(e) => handlePurchaseItemChange(row.id, 'unit', e.target.value)}
                            className="accounting-select w-full !h-8 !min-h-8 text-xs font-mono"
                          >
                            {unitOptions.map((u) => (
                              <option key={u.value} value={u.value}>
                                {u.label}
                              </option>
                            ))}
                            {row.unit && !unitOptions.some((u) => u.value === row.unit) && (
                              <option value={row.unit}>{row.unit}</option>
                            )}
                          </select>
                        </td>
                        <td className="py-2 px-2">
                          <input
                            type="number"
                            value={row.unitPrice || ''}
                            onChange={(e) => handlePurchaseItemChange(row.id, 'unitPrice', Number(e.target.value))}
                            placeholder="0"
                            className="accounting-input w-full !h-8 !min-h-8 text-xs font-mono text-right"
                          />
                        </td>
                        <td className="py-2 px-2">
                          <input
                            type="number"
                            min="0.1"
                            step="any"
                            value={row.quantity || ''}
                            onChange={(e) => handlePurchaseItemChange(row.id, 'quantity', Number(e.target.value))}
                            placeholder="1"
                            className="accounting-input w-full !h-8 !min-h-8 text-xs font-mono text-center"
                          />
                        </td>
                        <td className="py-2 px-3 text-right font-mono font-bold text-slate-800">
                          {formatRWF(Number(row.unitPrice || 0) * Number(row.quantity || 0))}
                        </td>
                        <td className="py-2 px-3 text-center">
                          <button
                            type="button"
                            onClick={() => handleDeletePurchaseRow(row.id)}
                            disabled={purchaseItems.length <= 1}
                            className="p-1 text-slate-400 hover:text-rose-600 disabled:opacity-30 rounded transition cursor-pointer"
                            title="Delete row"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Description / Purchase Memo */}
            <div className="ebm-form" data-title="Notes">
              <label className="accounting-label">Description / Intake Goods Memo</label>
              <textarea
                rows={2}
                value={purchaseNotes}
                onChange={(e) => setPurchaseNotes(e.target.value)}
                placeholder="Log supplier delivery note number, shelf location, or batch expiry date..."
                className="accounting-textarea w-full"
              />
            </div>

            {renderTransactionPanel()}

            {/* Bottom Total & Actions Bar */}
            <div className="ebm-totalbar flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-500 uppercase font-semibold">Total Supplier Payable:</span>
                <span className="text-lg font-bold font-mono text-brand-strong">{formatRWF(purchaseTotal)}</span>
              </div>

              <div className="flex items-center gap-2 self-end sm:self-auto">
                <button
                  type="submit"
                  disabled={isSubmittingPurchase}
                  className="accounting-btn-primary"
                >
                  <Check className="w-4 h-4" />
                  <span>{isSubmittingPurchase ? 'Saving...' : 'Save'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPurchaseSupplier('');
                    setPurchaseInvoiceRef('');
                    setPurchasePaymentMethod('Cash');
                    setPurchaseSupplierTin('');
                    setPurchaseSupplierContact('');
                    setPurchaseReceivedBy('');
                    setPurchaseNotes('');
                    setPurchaseItems([{ id: '1', productId: '', name: '', unit: 'pcs', unitPrice: 0, quantity: 1 }]);
                  }}
                  className="accounting-btn-secondary"
                >
                  <X className="w-4 h-4" />
                  <span>Close</span>
                </button>
              </div>
            </div>
          </form>
        )}

        {/* ===================================================================== */}
        {/* TAB 3: CASH IN FORM (3-Column Accounting Grid) */}
        {/* ===================================================================== */}
        {activeTab === 'cash_in' && (
          <form id="activity-form-cash_in" onSubmit={handleRecordCashIn} className="space-y-4">
            <div className="ebm-form" data-title="Receipt details">
              {/* Column 1 */}
              <div className="space-y-3">
                <div>
                  <label className="accounting-label">
                    Source of Inflow / Fund Provider <span className="text-rose-600">*</span>
                  </label>
                  <input
                    type="text"
                    value={cashInSource}
                    onChange={(e) => setCashInSource(e.target.value)}
                    placeholder="e.g. Bank of Kigali / Business Owner Capital"
                    required
                    className="accounting-input w-full"
                  />
                </div>
                <div>
                  <label className="accounting-label">
                    Inflow Amount (FRW) <span className="text-rose-600">*</span>
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={cashInAmount}
                    onChange={(e) => setCashInAmount(e.target.value)}
                    placeholder="e.g. 5000000"
                    required
                    className="accounting-input w-full font-mono"
                  />
                </div>
              </div>

              {/* Column 2 */}
              <div className="space-y-3">
                <div>
                  <label className="accounting-label">Reason / Capital Category</label>
                  <select
                    value={cashInReason}
                    onChange={(e) => setCashInReason(e.target.value)}
                    className="accounting-select w-full"
                  >
                    {CASH_IN_REASONS.map((r) => (
                      <option key={r.value} value={r.value}>{r.label}</option>
                    ))}
                  </select>
                  {CASH_IN_REASONS.find((r) => r.value === cashInReason)?.classification.note && (
                    <p className="mt-1 text-xs text-slate-500">
                      {CASH_IN_REASONS.find((r) => r.value === cashInReason)?.classification.note}
                    </p>
                  )}
                  {cashInReason === RECEIVABLE_COLLECTED && (
                    <div className="ebm-note mt-2 border border-success-line border-l-4 border-l-success bg-success-soft p-3 text-xs text-success-ink">
                      {openCreditSales.length === 0 ? (
                        <p>No credit sale is waiting for payment.</p>
                      ) : (
                        <>
                          <label className="accounting-label">Which sale is this payment for?</label>
                          <select
                            value={cashInSaleId}
                            onChange={(e) => pickCashInSale(e.target.value)}
                            className="accounting-select w-full"
                          >
                            <option value="">— Choose an unpaid sale —</option>
                            {openCreditSales.map((b) => (
                              <option key={b.saleId} value={b.saleId}>
                                {b.sale.customer || 'Customer'} · {b.sale.invoiceNumber || saleHeadline(b.sale)} · {formatRWF(b.outstanding)} owed
                              </option>
                            ))}
                          </select>
                          {linkedCashInSale && (
                            <p className="mt-1">
                              Sale total {formatRWF(linkedCashInSale.total)} · already paid {formatRWF(linkedCashInSale.collected)} ·{' '}
                              <strong>{formatRWF(linkedCashInSale.outstanding)} left</strong>
                            </p>
                          )}
                        </>
                      )}
                    </div>
                  )}
                </div>
                <div>
                  <label className="accounting-label">
                    Transaction Date <span className="text-rose-600">*</span>
                  </label>
                  <input
                    type="date"
                    value={cashInDate}
                    onChange={(e) => setCashInDate(e.target.value)}
                    required
                    className="accounting-input w-full"
                  />
                </div>
              </div>

              {/* Column 3 */}
              <div className="space-y-3">
                <div>
                  <label className="accounting-label">Bank Reference / Deposit Slip</label>
                  <input
                    type="text"
                    value={cashInBankRef}
                    onChange={(e) => setCashInBankRef(e.target.value)}
                    placeholder="e.g. TXN-8942-019"
                    className="accounting-input w-full"
                  />
                </div>
                <div>
                  <label className="accounting-label">Receiving Account / Drawer</label>
                  <input
                    type="text"
                    value={cashInAccount}
                    onChange={(e) => setCashInAccount(e.target.value)}
                    placeholder="BK Corporate / Main Cash Box"
                    className="accounting-input w-full"
                  />
                </div>
              </div>
            </div>

            {/* Description / Ledger Memo */}
            <div className="ebm-form" data-title="Notes">
              <label className="accounting-label">Description / Fund Allocation Notes</label>
              <textarea
                rows={2}
                value={cashInNotes}
                onChange={(e) => setCashInNotes(e.target.value)}
                placeholder="Specify credit tranche, interest rate, repayment terms, or equity agreement details..."
                className="accounting-textarea w-full"
              />
            </div>

            {renderTransactionPanel()}

            {/* Bottom Actions Bar */}
            <div className="ebm-totalbar flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-500 uppercase font-semibold">Total Inflow Credit:</span>
                <span className="text-lg font-bold font-mono text-emerald-700">
                  {formatRWF(Number(cashInAmount) || 0)}
                </span>
              </div>

              <div className="flex items-center gap-2 self-end sm:self-auto">
                <button type="submit" disabled={isSubmittingCashIn} className="accounting-btn-primary">
                  <Check className="w-4 h-4" />
                  <span>{isSubmittingCashIn ? 'Saving...' : 'Save'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCashInAmount('');
                    setCashInSource('');
                    setCashInReason('Loan received');
                    setCashInBankRef('');
                    setCashInAccount('');
                    setCashInNotes('');
                  }}
                  className="accounting-btn-secondary"
                >
                  <X className="w-4 h-4" />
                  <span>Close</span>
                </button>
              </div>
            </div>
          </form>
        )}

        {/* ===================================================================== */}
        {/* TAB 4: CASH OUT & EXPENSES FORM (3-Column Accounting Grid) */}
        {/* ===================================================================== */}
        {activeTab === 'cash_out' && (
          <div className="space-y-4">
            {/* Mode Switcher */}
            <div className="flex items-center gap-2 pb-2">
              <button
                type="button"
                onClick={() => setCashOutMode('single')}
                className={`text-xs font-semibold px-3 py-1 rounded-lg transition-colors cursor-pointer ${
                  cashOutMode === 'single'
                    ? 'bg-brand text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                Single Disbursement
              </button>
              <button
                type="button"
                onClick={() => setCashOutMode('batch')}
                className={`text-xs font-semibold px-3 py-1 rounded-lg transition-colors cursor-pointer ${
                  cashOutMode === 'batch'
                    ? 'bg-brand text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                Batch Multi-Invoice
              </button>
            </div>

            {cashOutMode === 'single' ? (
              <form id="activity-form-cash_out" onSubmit={handleRecordSingleCashOut} className="space-y-4">
                <div className="ebm-form" data-title="Expense details">
                  {/* Column 1 */}
                  <div className="space-y-3">
                    <div>
                      <label className="accounting-label">
                        Recipient / Expense Description <span className="text-rose-600">*</span>
                      </label>
                      <input
                        type="text"
                        value={cashOutDescription}
                        onChange={(e) => setCashOutDescription(e.target.value)}
                        placeholder="e.g. Office Electricity Bill or BK Loan"
                        required
                        className="accounting-input w-full"
                      />
                    </div>
                    <div>
                      <label className="accounting-label">
                        Amount (FRW) <span className="text-rose-600">*</span>
                      </label>
                      <input
                        type="number"
                        min="1"
                        value={cashOutAmount}
                        onChange={(e) => setCashOutAmount(e.target.value)}
                        placeholder="e.g. 350000"
                        required
                        className="accounting-input w-full font-mono"
                      />
                    </div>
                  </div>

                  {/* Column 2 */}
                  <div className="space-y-3">
                    <div>
                      <label className="accounting-label">
                        Expense Category <span className="text-rose-600">*</span>
                      </label>
                      {isExtraCostCashOut ? (
                        <div
                          className="accounting-input flex w-full items-center !bg-surface font-semibold text-ink"
                          aria-readonly="true"
                          title="Set by the purchase you are adding a cost to"
                        >
                          Extra cost on a purchase
                        </div>
                      ) : (
                        <select
                          value={cashOutCategory}
                          onChange={(e) => setCashOutCategory(e.target.value)}
                          className="accounting-select w-full"
                        >
                          {sectorExpenseCategories.length > 0 && (
                            <optgroup label={`${activeSme.businessType || 'Your business'} expenses`}>
                              {sectorExpenseCategories.map((c) => (
                                <option key={c} value={c}>{c}</option>
                              ))}
                            </optgroup>
                          )}
                          <optgroup label="Business expenses (reduce profit)">
                            {CASH_OUT_CATEGORIES.filter((c) => c.group === 'expense' && c.value !== PURCHASE_EXTRA_COST).map((c) => (
                              <option key={c.value} value={c.value}>{c.label}</option>
                            ))}
                          </optgroup>
                          <optgroup label="Other payments (not expenses)">
                            {CASH_OUT_CATEGORIES.filter((c) => c.group === 'non_expense').map((c) => (
                              <option key={c.value} value={c.value}>{c.label}</option>
                            ))}
                          </optgroup>
                        </select>
                      )}
                      {isExtraCostCashOut && (
                        <div className="ebm-note mt-2 border border-brand-line border-l-4 border-l-brand bg-brand-soft p-3 text-xs text-brand-strong">
                          {costPurchase ? (
                            <>
                              <div className="mb-2 flex items-start justify-between gap-2">
                                <div>
                                  <div className="font-bold">
                                    For purchase from {costPurchase.supplier || 'supplier'}
                                    {costPurchase.invoiceRef ? ` · ${costPurchase.invoiceRef}` : ''}
                                  </div>
                                  <div className="text-slate-600">
                                    {costPurchase.date} · price paid to supplier {formatRWF(Number(costPurchase.totalAmount || 0))}
                                    {(extraCosts.get(costPurchaseId)?.total || 0) > 0 &&
                                      ` · extra costs so far ${formatRWF(extraCosts.get(costPurchaseId)!.total)}`}
                                  </div>
                                </div>
                                <button type="button" onClick={cancelExtraCost} className="cell-btn cell-btn-dark cell-btn-sm">
                                  <X /> Cancel
                                </button>
                              </div>
                              <label className="accounting-label">Type of cost</label>
                              <select
                                value={costType}
                                onChange={(e) => {
                                  const next = e.target.value;
                                  if (!cashOutDescription.trim() || cashOutDescription === costLabel(costType, costPurchase)) {
                                    setCashOutDescription(costLabel(next, costPurchase));
                                  }
                                  setCostType(next);
                                  setCostToStock(STOCK_COST_TYPES.has(next));
                                }}
                                className="accounting-select w-full"
                              >
                                {PURCHASE_COST_TYPES.map((t) => (
                                  <option key={t} value={t}>{t}</option>
                                ))}
                              </select>
                              <label className="mt-3 flex items-start gap-2 font-semibold">
                                <input
                                  type="checkbox"
                                  checked={costToStock}
                                  onChange={(e) => setCostToStock(e.target.checked)}
                                  className="mt-0.5 h-4 w-4 accent-brand"
                                />
                                <span>
                                  Add to the cost price of these goods (landed cost)
                                  <span className="block font-normal text-slate-600">
                                    {costToStock
                                      ? 'The cost is spread over the products bought and counted when they are sold — not as an expense today.'
                                      : 'Counted as an expense today (reduces this period’s profit).'}
                                  </span>
                                </span>
                              </label>
                              {costToStock && Number(cashOutAmount) > 0 && landedPlan && (
                                <div className="mt-2 border border-slate-300 bg-white">
                                  {landedPlan.lines.length === 0 ? (
                                    <p className="px-3 py-2 text-slate-600">
                                      None of these products is still in stock, so this cost will be counted as an expense.
                                    </p>
                                  ) : (
                                    <table className="w-full text-xs">
                                      <thead>
                                        <tr className="bg-surface text-left text-slate-500">
                                          <th className="px-2 py-1.5">Product</th>
                                          <th className="px-2 py-1.5 text-right">Share</th>
                                          <th className="px-2 py-1.5 text-right">In stock</th>
                                          <th className="px-2 py-1.5 text-right">Cost price now → new</th>
                                        </tr>
                                      </thead>
                                      <tbody>
                                        {landedPlan.lines.map((l) => (
                                          <tr key={l.productId} className="border-t border-slate-200 text-ink">
                                            <td className="px-2 py-1.5 font-semibold">{l.name}</td>
                                            <td className="px-2 py-1.5 text-right font-mono">{formatRWF(l.share)}</td>
                                            <td className="px-2 py-1.5 text-right font-mono">{l.stockOnHand}</td>
                                            <td className="px-2 py-1.5 text-right font-mono">
                                              {formatRWF(l.currentCost)} → <strong className="text-brand-strong">{formatRWF(l.newCost)}</strong>
                                            </td>
                                          </tr>
                                        ))}
                                      </tbody>
                                    </table>
                                  )}
                                  {landedPlan.expensed > 0 && landedPlan.lines.length > 0 && (
                                    <p className="border-t border-slate-200 px-2 py-1.5 text-warning-ink">
                                      {formatRWF(landedPlan.expensed)} is for goods already sold or not in your product list, so it is counted as an expense.
                                    </p>
                                  )}
                                </div>
                              )}
                            </>
                          ) : (
                            <div className="flex items-center justify-between gap-2">
                              <span>Choose a purchase first: use “Add cost” on a purchase in the activities list.</span>
                              <button type="button" onClick={cancelExtraCost} className="cell-btn cell-btn-dark cell-btn-sm">
                                <X /> Cancel
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                      {CASH_OUT_CATEGORIES.find((c) => c.value === cashOutCategory)?.classification.note && (
                        <p className="mt-1 text-xs text-slate-500">
                          {CASH_OUT_CATEGORIES.find((c) => c.value === cashOutCategory)?.classification.note}
                        </p>
                      )}
                      {cashOutCategory === SUPPLIER_SETTLEMENT && (
                        <div className="ebm-note mt-2 border border-warning-line border-l-4 border-l-warning bg-warning-soft p-3 text-xs text-warning-ink">
                          {openCreditPurchases.length === 0 ? (
                            <p>No credit purchase is waiting to be paid.</p>
                          ) : (
                            <>
                              <label className="accounting-label">Which purchase are you paying for?</label>
                              <select
                                value={cashOutPurchaseId}
                                onChange={(e) => pickCashOutPurchase(e.target.value)}
                                className="accounting-select w-full"
                              >
                                <option value="">— Choose an unpaid supplier bill —</option>
                                {openCreditPurchases.map((b) => (
                                  <option key={b.purchaseId} value={b.purchaseId}>
                                    {b.purchase.supplier || 'Supplier'} · {b.purchase.invoiceRef || b.purchase.date} · {formatRWF(b.outstanding)} owed
                                  </option>
                                ))}
                              </select>
                              {linkedCashOutPurchase && (
                                <p className="mt-1">
                                  Bill total {formatRWF(linkedCashOutPurchase.total)} · already paid {formatRWF(linkedCashOutPurchase.paid)} ·{' '}
                                  <strong>{formatRWF(linkedCashOutPurchase.outstanding)} left</strong>
                                </p>
                              )}
                            </>
                          )}
                        </div>
                      )}
                      {isMaintenanceCashOut && (
                        <div className="ebm-note mt-2 border border-info-line border-l-4 border-l-info bg-info-soft p-3 text-xs text-info-ink">
                          {equipmentForMaintenance.length === 0 ? (
                            <p>
                              You have no registered machines yet. Add them in{' '}
                              <Link to="/profile" className="font-semibold underline">Business Profile → Machinery &amp; Equipment</Link>{' '}
                              first, then record their maintenance here.
                            </p>
                          ) : (
                            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                              <div className="sm:col-span-2">
                                <label className="accounting-label">
                                  Machine / equipment serviced <span className="text-rose-600">*</span>
                                </label>
                                <select
                                  value={maintEquipmentId}
                                  onChange={(e) => pickMaintenanceEquipment(e.target.value)}
                                  className="accounting-select w-full"
                                >
                                  <option value="">— Choose a registered machine —</option>
                                  {equipmentForMaintenance.map((eq) => (
                                    <option key={eq.id} value={eq.id}>
                                      {eq.name}{eq.category ? ` (${eq.category})` : ''}
                                    </option>
                                  ))}
                                </select>
                              </div>
                              <div className="sm:col-span-2">
                                <label className="accounting-label">
                                  Maintenance work done <span className="text-rose-600">*</span>
                                </label>
                                <textarea
                                  rows={2}
                                  value={maintWork}
                                  onChange={(e) => setMaintWork(e.target.value)}
                                  placeholder="e.g. Oil change, replaced drive belt, cleaned filters"
                                  className="accounting-input w-full"
                                />
                              </div>
                              <div>
                                <label className="accounting-label">Done by (technician / company)</label>
                                <input
                                  type="text"
                                  value={maintProvider}
                                  onChange={(e) => setMaintProvider(e.target.value)}
                                  placeholder="e.g. Kigali Machinery Services"
                                  className="accounting-input w-full"
                                />
                              </div>
                              <div>
                                <label className="accounting-label">Next service due</label>
                                <input
                                  type="date"
                                  value={maintNextDate}
                                  min={cashOutDate}
                                  onChange={(e) => setMaintNextDate(e.target.value)}
                                  className="accounting-input w-full"
                                />
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                      {isExpenseCategory && !isExtraCostCashOut && (
                        <ProjectLinkPicker projects={openProjects} value={costLink} onChange={setCostLink} subject="this expense" />
                      )}
                      {isExpenseCategory && !isMaintenanceCashOut && !isExtraCostCashOut && equipmentForMaintenance.length > 0 && (
                        <div className="mt-2">
                          <label className="accounting-label">Charge to an asset (optional)</label>
                          <select
                            value={runAssetId}
                            onChange={(e) => setRunAssetId(e.target.value)}
                            className="accounting-select w-full"
                          >
                            <option value="">— General business cost —</option>
                            {equipmentForMaintenance.map((eq) => (
                              <option key={eq.id} value={eq.id}>
                                {eq.name}{eq.category ? ` (${eq.category})` : ''}
                              </option>
                            ))}
                          </select>
                          <p className="mt-1 text-xs text-slate-500">
                            Fuel, insurance or tyres for one vehicle or machine: link it to see that asset&rsquo;s real earnings in Reports → Asset performance.
                          </p>
                        </div>
                      )}
                      {cashOutCategory === 'Asset Purchase' && (
                        <div className="ebm-note mt-2 border border-warning-line border-l-4 border-l-warning bg-warning-soft p-3 text-xs text-warning-ink">
                          <label className="flex items-center gap-2 font-semibold">
                            <input
                              type="checkbox"
                              checked={assetAddToRegister}
                              onChange={(e) => setAssetAddToRegister(e.target.checked)}
                              className="h-4 w-4 accent-warning"
                            />
                            Also add it to Machinery &amp; Equipment (shows on the balance sheet)
                          </label>
                          {assetAddToRegister && (
                            <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-3">
                              <div>
                                <label className="accounting-label">Item name</label>
                                <input
                                  type="text"
                                  value={assetName}
                                  onChange={(e) => setAssetName(e.target.value)}
                                  placeholder={cashOutDescription || 'e.g. Delivery motorbike'}
                                  className="accounting-input w-full"
                                />
                              </div>
                              <div>
                                <label className="accounting-label">Equipment category</label>
                                <select
                                  value={assetCategory}
                                  onChange={(e) => {
                                    setAssetCategory(e.target.value);
                                    setAssetLifeYears(String(suggestedLife(e.target.value)));
                                  }}
                                  className="accounting-select w-full"
                                >
                                  {equipmentCategoryOptions.map((c) => (
                                    <option key={c} value={c}>{c}</option>
                                  ))}
                                </select>
                              </div>
                              <div>
                                <label className="accounting-label">Service life (years)</label>
                                <input
                                  type="number"
                                  min="1"
                                  max="50"
                                  value={assetLifeYears}
                                  onChange={(e) => setAssetLifeYears(e.target.value)}
                                  className="accounting-input w-full font-mono"
                                />
                              </div>
                            </div>
                          )}
                          <p className="mt-2">
                            The amount becomes its purchase cost and the payment date its purchase date. You can edit it later in{' '}
                            <Link to="/profile" className="font-semibold underline">Business Profile</Link>.
                          </p>
                        </div>
                      )}
                      {cashOutCategory === 'Loan Repayment' && applications.some((a) => a.disbursed || a.status === 'Disbursed') && (
                        <p className="mt-1 border-l-4 border-l-info bg-info-soft px-2 py-1.5 text-xs text-info-ink">
                          Payments on Elevata loans made from the Repayments page are already counted. Record here only repayments to other lenders.
                        </p>
                      )}
                    </div>
                    <div>
                      <label className="accounting-label">
                        Payment Date <span className="text-rose-600">*</span>
                      </label>
                      <input
                        type="date"
                        value={cashOutDate}
                        onChange={(e) => setCashOutDate(e.target.value)}
                        required
                        className="accounting-input w-full"
                      />
                    </div>
                  </div>

                  {/* Column 3 */}
                  <div className="space-y-3">
                    <div>
                      <label className="accounting-label">Voucher / Receipt Reference</label>
                      <input
                        type="text"
                        value={cashOutVoucherRef}
                        onChange={(e) => setCashOutVoucherRef(e.target.value)}
                        placeholder="e.g. Receipt #84092"
                        className="accounting-input w-full"
                      />
                    </div>
                    <div>
                      <label className="accounting-label">Approval Authority</label>
                      <input
                        type="text"
                        value={cashOutApproval}
                        onChange={(e) => setCashOutApproval(e.target.value)}
                        placeholder={activeSme.ownerName || 'Finance Manager'}
                        className="accounting-input w-full"
                      />
                    </div>
                  </div>
                </div>

                {/* Description / Ledger Memo */}
                <div className="ebm-form" data-title="Notes">
                  <label className="accounting-label">Description / Accounting Justification</label>
                  <textarea
                    rows={2}
                    value={cashOutNotes}
                    onChange={(e) => setCashOutNotes(e.target.value)}
                    placeholder="Log disbursement details, department charge code, or invoice approval notes..."
                    className="accounting-textarea w-full"
                  />
                </div>

                {renderTransactionPanel()}

                {/* Bottom Actions Bar */}
                <div className="ebm-totalbar flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-slate-500 uppercase font-semibold">Total Debit Outflow:</span>
                    <span className="text-lg font-bold font-mono text-rose-700">
                      {formatRWF(Number(cashOutAmount) || 0)}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 self-end sm:self-auto">
                    <button type="submit" disabled={isSubmittingCashOut} className="accounting-btn-primary">
                      <Check className="w-4 h-4" />
                      <span>{isSubmittingCashOut ? 'Saving...' : 'Save'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setCashOutAmount('');
                        setCashOutDescription('');
                        setCashOutVoucherRef('');
                        setCashOutApproval('');
                        setCashOutNotes('');
                      }}
                      className="accounting-btn-secondary"
                    >
                      <X className="w-4 h-4" />
                      <span>Close</span>
                    </button>
                  </div>
                </div>
              </form>
            ) : (

              /* Batch Invoices Mode */
              <form id="activity-form-cash_out" onSubmit={handleRecordBatchCashOut} className="space-y-4">
                <div className="ebm-form" data-title="Batch details">
                  <div>
                    <label className="accounting-label">
                      Batch Effective Date <span className="text-rose-600">*</span>
                    </label>
                    <input
                      type="date"
                      value={cashOutDate}
                      onChange={(e) => setCashOutDate(e.target.value)}
                      required
                      className="accounting-input w-full"
                    />
                  </div>
                </div>

                <div className="ebm-table overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-100 text-body font-bold border-b border-slate-300 text-xs uppercase tracking-wider">
                        <th className="py-2 px-3 w-10 text-center">#</th>
                        <th className="py-2 px-3 min-w-[200px]">Expense Description</th>
                        <th className="py-2 px-3 w-56">Category</th>
                        <th className="py-2 px-3 w-40">Payment Method</th>
                        <th className="py-2 px-3 w-40 text-right">Amount (FRW)</th>
                        <th className="py-2 px-3 w-14 text-center">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line bg-white">
                      {cashOutBatchLines.map((row, idx) => (
                        <tr key={row.id} className="hover:bg-slate-50/70">
                          <td className="py-2 px-3 text-center font-mono text-slate-400 font-bold">{idx + 1}</td>
                          <td className="py-2 px-2">
                            <input
                              type="text"
                              value={row.description}
                              onChange={(e) => handleBatchLineChange(row.id, 'description', e.target.value)}
                              placeholder="e.g. Office supplies or Internet"
                              className="accounting-input w-full !h-8 !min-h-8 text-xs"
                            />
                          </td>
                          <td className="py-2 px-2">
                            <select
                              value={row.category}
                              onChange={(e) => handleBatchLineChange(row.id, 'category', e.target.value)}
                              className="accounting-select w-full !h-8 !min-h-8 text-xs"
                            >
                              {sectorExpenseCategories.map((c) => (
                                <option key={c} value={c}>{c}</option>
                              ))}
                              {CASH_OUT_CATEGORIES.filter((c) => c.group === 'expense' && c.value !== MAINTENANCE_CATEGORY && c.value !== PURCHASE_EXTRA_COST).map((c) => (
                                <option key={c.value} value={c.value}>{c.value}</option>
                              ))}
                            </select>
                          </td>
                          <td className="py-2 px-2">
                            <select
                              value={row.paymentMethod}
                              onChange={(e) => handleBatchLineChange(row.id, 'paymentMethod', e.target.value)}
                              className="accounting-select w-full !h-8 !min-h-8 text-xs"
                            >
                              <option value="Cash">Cash</option>
                              <option value="Mobile Money">MoMo</option>
                              <option value="Bank Transfer">Bank Wire</option>
                            </select>
                          </td>
                          <td className="py-2 px-2">
                            <input
                              type="number"
                              value={row.amount || ''}
                              onChange={(e) => handleBatchLineChange(row.id, 'amount', Number(e.target.value))}
                              placeholder="0"
                              className="accounting-input w-full !h-8 !min-h-8 text-xs font-mono text-right"
                            />
                          </td>
                          <td className="py-2 px-3 text-center">
                            <button
                              type="button"
                              onClick={() => handleDeleteBatchLine(row.id)}
                              disabled={cashOutBatchLines.length <= 1}
                              className="p-1 text-slate-400 hover:text-rose-600 disabled:opacity-30 rounded transition cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="flex items-center justify-between pt-2">
                  <button
                    type="button"
                    onClick={handleAddBatchLine}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-brand px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-hover cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Expense Line</span>
                  </button>
                  <div className="text-right">
                    <span className="text-xs text-slate-500 font-semibold mr-2">Batch Total:</span>
                    <span className="font-mono font-bold text-rose-700">{formatRWF(batchTotal)}</span>
                  </div>
                </div>

                {renderTransactionPanel()}

                <div className="flex items-center justify-end gap-2 pt-4 border-t border-line">
                  <button type="submit" disabled={isSubmittingCashOut} className="accounting-btn-primary">
                    <Check className="w-4 h-4" />
                    <span>{isSubmittingCashOut ? 'Saving...' : 'Save Batch'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setCashOutMode('single')}
                    className="accounting-btn-secondary"
                  >
                    <X className="w-4 h-4" />
                    <span>Close</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        )}

        {/* ===================================================================== */}
        {/* PROJECTS & MILESTONES: client contracts, payments received, linked costs */}
        {/* ===================================================================== */}
        {activeTab === 'projects' && (
          <ProjectsWorkspace
            projects={projectsState.projects}
            loading={projectsState.loading}
            loadError={projectsState.error}
            upsert={projectsState.upsert}
            drop={projectsState.drop}
            showToast={(text) => showToast(text)}
            showError={showError}
            onMoneyChanged={refreshBusinessData}
          />
        )}

        {/* ===================================================================== */}
        {/* TAB 5: OTHER ACTIVITIES FORM (3-Column Accounting Grid) */}
        {/* ===================================================================== */}
        {activeTab === 'other' && (
          <form id="activity-form-other" onSubmit={handleRecordOtherActivity} className="space-y-4">
            <div className="border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs text-indigo-900">
              Working on a job for a client? Record it under{' '}
              <button type="button" onClick={() => setActiveTab('projects')} className="font-semibold underline">
                Projects &amp; Milestones
              </button>{' '}
              instead: total amount, advance, milestones and each installment until it is fully paid.
            </div>
            <div className="ebm-form" data-title="Activity details">
              {/* Column 1 */}
              <div className="space-y-3">
                <div>
                  <label className="accounting-label">
                    Activity Title / Contract Name <span className="text-rose-600">*</span>
                  </label>
                  <input
                    type="text"
                    value={otherTitle}
                    onChange={(e) => setOtherTitle(e.target.value)}
                    placeholder="e.g. RDB Business Registration"
                    required
                    className="accounting-input w-full"
                  />
                </div>
                <div>
                  <label className="accounting-label">Milestone Classification</label>
                  <input
                    type="text"
                    value={otherCategory}
                    onChange={(e) => setOtherCategory(e.target.value)}
                    list="milestone-category-options"
                    placeholder={`e.g. ${template.milestoneCategories.slice(0, 2).join(' / ')}`}
                    className="accounting-input w-full"
                  />
                  <datalist id="milestone-category-options">
                    {template.milestoneCategories.map((c) => (
                      <option key={c} value={c} />
                    ))}
                  </datalist>
                </div>
              </div>

              {/* Column 2 */}
              <div className="space-y-3">
                <div>
                  <label className="accounting-label">Execution Status</label>
                  <select
                    value={otherStatus}
                    onChange={(e) => setOtherStatus(e.target.value as any)}
                    className="accounting-select w-full"
                  >
                    <option value="Completed">Completed / Certified</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Planned">Planned</option>
                    <option value="On Hold">On Hold</option>
                  </select>
                </div>
                <div>
                  <label className="accounting-label">
                    Date of Milestone <span className="text-rose-600">*</span>
                  </label>
                  <input
                    type="date"
                    value={otherDate}
                    onChange={(e) => setOtherDate(e.target.value)}
                    required
                    className="accounting-input w-full"
                  />
                </div>
              </div>

              {/* Column 3 */}
              <div className="space-y-3">
                <div>
                  <label className="accounting-label">Amount involved (FRW, optional)</label>
                  <input
                    type="number"
                    value={otherAmount}
                    onChange={(e) => setOtherAmount(e.target.value)}
                    placeholder="e.g. 12000000"
                    className="accounting-input w-full font-mono"
                  />
                </div>
              </div>
            </div>

            {/* Description / Ledger Memo */}
            <div className="ebm-form" data-title="Notes">
              <label className="accounting-label">Description / Activity Deliverables</label>
              <textarea
                rows={2}
                value={otherDescription}
                onChange={(e) => setOtherDescription(e.target.value)}
                placeholder="Log contract milestones, terms of engagement, or compliance documentation..."
                className="accounting-textarea w-full"
              />
            </div>

            {renderTransactionPanel()}

            {/* Bottom Actions Bar */}
            <div className="ebm-totalbar flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-500 uppercase font-semibold">Contract Valuation:</span>
                <span className="text-lg font-bold font-mono text-purple-700">
                  {formatRWF(Number(otherAmount) || 0)}
                </span>
              </div>

              <div className="flex items-center gap-2 self-end sm:self-auto">
                <button type="submit" disabled={isSubmittingOther} className="accounting-btn-primary">
                  <Check className="w-4 h-4" />
                  <span>{isSubmittingOther ? 'Saving...' : 'Save'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setOtherTitle('');
                    setOtherDescription('');
                    setOtherAmount('');
                  }}
                  className="accounting-btn-secondary"
                >
                  <X className="w-4 h-4" />
                  <span>Close</span>
                </button>
              </div>
            </div>
          </form>
        )}
        </div>
      </div>

      {/* ========================================================================= */}
      {/* UNIFIED ACTIVITIES HISTORY LEDGER */}
      {/* ========================================================================= */}
      {showLedgerView && (
        <section className="cell-panel">
          <div className="cell-title">
            <h2 className="flex items-center gap-2"><FileText className="h-4 w-4" /> Activities ledger</h2>
            <small>All records for {activeSme.name}</small>
          </div>

          <div className="cell-toolbar">
            <div className="relative min-w-[220px] flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search activities or parties…"
                className="w-full pl-9 pr-3"
              />
            </div>
            <select value={ledgerFilter} onChange={(e) => setLedgerFilter(e.target.value as any)} className="w-64 px-3">
              <option value="all">All activities ({allActivities.length})</option>
              <option value="unpaid">Unpaid credit sales ({openCreditSales.length})</option>
              <option value="sales">Sales ({salesList.length})</option>
              <option value="unpaid_purchases">Unpaid supplier bills ({openCreditPurchases.length})</option>
              <option value="purchases">Purchases ({purchasesList.length})</option>
              <option value="cash_in">Cash in ({cashInsList.length})</option>
              <option value="cash_out">Cash out &amp; expenses ({cashOutsCombined.length})</option>
              <option value="other">Milestones ({otherList.length})</option>
            </select>
            <button
              type="button"
              onClick={() => setLedgerOrder(ledgerOrder === 'newest' ? 'oldest' : 'newest')}
              className="cell-btn cell-btn-dark whitespace-nowrap"
              aria-label={`Sorted ${ledgerOrder} first — click to switch`}
              title="Click to switch between newest and oldest first"
            >
              <ArrowDownUp />
              {ledgerOrder === 'newest' ? 'Newest first' : 'Oldest first'}
            </button>
          </div>

          {openCreditSales.length > 0 && (
            <button
              type="button"
              onClick={() => setLedgerFilter('unpaid')}
              className="flex w-full items-center justify-between gap-3 border-b border-warning-line bg-warning-soft px-4 py-2.5 text-left text-sm text-warning-ink hover:bg-warning-soft/70"
            >
              <span>
                <strong>Customers owe you {formatRWF(totalOwedByCustomers)}</strong> on {openCreditSales.length} credit sale
                {openCreditSales.length === 1 ? '' : 's'}.
              </span>
              <span className="font-semibold underline">Show unpaid sales</span>
            </button>
          )}

          {openCreditPurchases.length > 0 && (
            <button
              type="button"
              onClick={() => setLedgerFilter('unpaid_purchases')}
              className="flex w-full items-center justify-between gap-3 border-b border-danger-line bg-danger-soft px-4 py-2.5 text-left text-sm text-danger-ink hover:bg-danger-soft/70"
            >
              <span>
                <strong>You owe suppliers {formatRWF(totalOwedToSuppliers)}</strong> on {openCreditPurchases.length} credit purchase
                {openCreditPurchases.length === 1 ? '' : 's'}.
              </span>
              <span className="font-semibold underline">Show unpaid bills</span>
            </button>
          )}

          <div className="overflow-x-auto">
            <table className="cell-table min-w-[960px]">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Type</th>
                  <th>Title / description</th>
                  <th>Party</th>
                  <th>Category / payment</th>
                  <th className="text-right">Amount (FRW)</th>
                  <th className="text-right">Total cost (FRW)</th>
                  <th>Status</th>
                  <th className="w-28 text-center">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredActivities.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-12 text-center">
                      <Activity className="mx-auto mb-2 h-8 w-8 text-slate-300" />
                      <p className="font-semibold text-slate-600">No activities match</p>
                      <p className="text-sm text-slate-500">Use the form above to record sales, purchases, cash flow or milestones.</p>
                    </td>
                  </tr>
                ) : (
                  sortedActivities.map((act) => {
                    const badge: Record<string, string> = {
                      sales: 'bg-success-soft text-success-ink border-success-line',
                      purchases: 'bg-brand-soft text-brand-strong border-brand-line',
                      cash_in: 'bg-teal-50 text-teal-700 border-teal-200',
                      cash_out: 'bg-warning-soft text-warning-ink border-warning-line',
                      other: 'bg-purple-50 text-purple-700 border-purple-200',
                    };
                    const purchaseRaw = act.type === 'purchases' ? (act.raw as PurchaseTransaction) : undefined;
                    const extra = purchaseRaw ? extraCosts.get(String(act.originalId)) : undefined;
                    const extraTotal = extra?.total || 0;
                    const costOpen = openCostId === act.id;
                    return (
                      <Fragment key={act.id}>
                      <tr className={costOpen ? '!bg-brand-soft' : ''}>
                        <td className="whitespace-nowrap font-mono text-sm">{act.date}</td>
                        <td className="whitespace-nowrap">
                          <span className={`border px-2 py-0.5 text-xs font-semibold ${badge[act.type] || ''}`}>{act.typeLabel}</span>
                        </td>
                        <td>
                          <div className="font-semibold">{act.title}</div>
                          {act.memo && <div className="line-clamp-1 text-xs text-slate-500">{act.memo}</div>}
                          {extra && (
                            <div className="mt-0.5 text-xs text-brand-strong">
                              + {extra.items.length} extra cost{extra.items.length === 1 ? '' : 's'} linked
                            </div>
                          )}
                          {act.type === 'cash_out' &&
                            (act.raw as { category?: string; metadata?: Record<string, unknown> }).category === PURCHASE_EXTRA_COST && (
                              <div className="mt-0.5 text-xs text-brand-strong">
                                Extra cost on purchase from {String((act.raw as { metadata?: Record<string, unknown> }).metadata?.payee || 'supplier')}
                              </div>
                            )}
                        </td>
                        <td>
                          <div className="font-medium">{act.party || '—'}</div>
                          {act.contact && <div className="font-mono text-xs text-slate-500">{act.contact}</div>}
                          {act.reference && <div className="font-mono text-xs text-slate-500">Ref {act.reference}</div>}
                        </td>
                        <td className="text-sm">
                          <div>{act.category}</div>
                          {act.paymentMethod && act.paymentMethod !== act.category && (
                            <div className="text-xs text-slate-500">{act.paymentMethod}</div>
                          )}
                        </td>
                        <td className="whitespace-nowrap text-right font-mono font-semibold">
                          {act.amount > 0 ? (
                            act.isPositive ? (
                              <span className="text-success">+{formatRWF(act.amount)}</span>
                            ) : (
                              <span className="text-danger">-{formatRWF(act.amount)}</span>
                            )
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>
                        <td className="whitespace-nowrap text-right">
                          {purchaseRaw ? (
                            <div className="space-y-1">
                              <div className="font-mono font-bold text-ink">{formatRWF(act.amount + extraTotal)}</div>
                              <div className="text-xs text-slate-500">
                                {extraTotal > 0 ? `incl. ${formatRWF(extraTotal)} extra` : 'no extra costs'}
                              </div>
                              <button
                                type="button"
                                onClick={() => setOpenCostId(costOpen ? null : act.id)}
                                className={`cell-btn cell-btn-sm ${costOpen ? 'cell-btn-dark' : 'cell-btn-primary'}`}
                                aria-expanded={costOpen}
                              >
                                <Eye /> {costOpen ? 'Hide' : 'View'}
                              </button>
                            </div>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>
                        <td>
                          {(() => {
                            const bill = act.type === 'purchases' ? purchaseBalances.get(String(act.originalId)) : undefined;
                            if (bill) {
                              const billTone =
                                bill.state === 'paid'
                                  ? 'bg-success-soft text-success-ink border-success-line'
                                  : bill.state === 'partial'
                                  ? 'bg-warning-soft text-warning-ink border-warning-line'
                                  : 'bg-danger-soft text-danger-ink border-danger-line';
                              return (
                                <div className="space-y-1">
                                  <span className={`inline-block border px-2 py-0.5 text-xs font-semibold ${billTone}`}>{CREDIT_STATE_LABEL[bill.state]}</span>
                                  {bill.state !== 'unpaid' && (
                                    <div className="text-xs text-slate-500">
                                      {formatRWF(bill.paid)} of {formatRWF(bill.total)}
                                    </div>
                                  )}
                                  {bill.outstanding > 0 && (
                                    <button type="button" onClick={() => openPaySupplier(bill.purchaseId)} className="cell-btn cell-btn-warning cell-btn-sm">
                                      <Coins /> Pay supplier
                                    </button>
                                  )}
                                </div>
                              );
                            }
                            const credit = act.type === 'sales' ? creditBalances.get(String(act.originalId)) : undefined;
                            if (!credit) {
                              return <span className="bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700">{act.status || 'Logged'}</span>;
                            }
                            const tone =
                              credit.state === 'paid'
                                ? 'bg-success-soft text-success-ink border-success-line'
                                : credit.state === 'partial'
                                ? 'bg-warning-soft text-warning-ink border-warning-line'
                                : 'bg-danger-soft text-danger-ink border-danger-line';
                            return (
                              <div className="space-y-1">
                                <span className={`inline-block border px-2 py-0.5 text-xs font-semibold ${tone}`}>{CREDIT_STATE_LABEL[credit.state]}</span>
                                {credit.state !== 'unpaid' && (
                                  <div className="text-xs text-slate-500">
                                    {formatRWF(credit.collected)} of {formatRWF(credit.total)}
                                  </div>
                                )}
                                {credit.outstanding > 0 && (
                                  <button
                                    type="button"
                                    onClick={() => openReceivePayment(credit.saleId)}
                                    className="cell-btn cell-btn-success cell-btn-sm"
                                  >
                                    <Coins /> Receive payment
                                  </button>
                                )}
                              </div>
                            );
                          })()}
                        </td>
                        <td className="text-center">
                          <div className="inline-flex">
                          {act.type === 'purchases' && (
                            <button
                              type="button"
                              onClick={() => startExtraCost(String(act.originalId))}
                              className="cell-btn cell-btn-primary cell-btn-sm"
                              title="Add transport, security or other cost for this purchase"
                            >
                              <Plus /> Add cost
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleDeleteActivity(act)}
                            className="cell-btn cell-btn-danger cell-btn-sm"
                            title="Delete record"
                            aria-label="Delete record"
                          >
                            <Trash2 />
                          </button>
                          </div>
                        </td>
                      </tr>
                      {costOpen && purchaseRaw && (
                        <tr>
                          <td colSpan={9} className="!bg-brand-soft/40 !p-0">
                            <div className="grid grid-cols-1 gap-0 xl:grid-cols-2">
                              {/* Cost of one unit */}
                              <div className="border-b border-slate-300 xl:border-b-0 xl:border-r">
                                <div className="flex items-center justify-between bg-brand-strong px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-white">
                                  <span>Cost of one unit</span>
                                  <span className="font-mono normal-case">price + share of extra costs</span>
                                </div>
                                <table className="w-full bg-white text-xs">
                                  <thead>
                                    <tr className="bg-surface text-left text-slate-500">
                                      <th className="px-3 py-1.5">Item</th>
                                      <th className="px-3 py-1.5 text-right">Qty</th>
                                      <th className="px-3 py-1.5 text-right">Unit price</th>
                                      <th className="px-3 py-1.5 text-right">Extra share</th>
                                      <th className="px-3 py-1.5 text-right">Real unit cost</th>
                                    </tr>
                                  </thead>
                                  <tbody>
                                    {purchaseUnitCosts(purchaseRaw, extraTotal).map((u, i) => (
                                      <tr key={`${u.name}-${i}`} className="border-t border-slate-200 text-ink">
                                        <td className="px-3 py-1.5 font-semibold">{u.name}</td>
                                        <td className="px-3 py-1.5 text-right font-mono">{u.quantity} {u.unit}</td>
                                        <td className="px-3 py-1.5 text-right font-mono">{formatRWF(u.unitPrice)}</td>
                                        <td className="px-3 py-1.5 text-right font-mono text-slate-600">{formatRWF(u.extraShare)}</td>
                                        <td className="px-3 py-1.5 text-right font-mono font-bold text-brand-strong">
                                          {formatRWF(u.landedUnitCost)}
                                          {u.landedUnitCost !== u.unitPrice && u.unitPrice > 0 && (
                                            <span className="ml-1 font-normal text-warning-ink">
                                              (+{Math.round(((u.landedUnitCost - u.unitPrice) / u.unitPrice) * 100)}%)
                                            </span>
                                          )}
                                        </td>
                                      </tr>
                                    ))}
                                    {(purchaseRaw.items || []).length === 0 && (
                                      <tr><td colSpan={5} className="px-3 py-2 text-slate-500">This purchase has no item lines.</td></tr>
                                    )}
                                  </tbody>
                                </table>
                              </div>

                              {/* Extra costs */}
                              <div>
                                <div className="flex items-center justify-between bg-brand-strong px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-white">
                                  <span>Extra costs ({extra?.items.length || 0})</span>
                                  <button
                                    type="button"
                                    onClick={() => startExtraCost(String(act.originalId))}
                                    className="flex items-center gap-1 bg-white/15 px-2 py-0.5 normal-case hover:bg-white/25"
                                  >
                                    <Plus className="h-3 w-3" /> Add cost
                                  </button>
                                </div>
                                {extra && extra.items.length > 0 ? (
                                  <table className="w-full bg-white text-xs">
                                    <thead>
                                      <tr className="bg-surface text-left text-slate-500">
                                        <th className="px-3 py-1.5">Date</th>
                                        <th className="px-3 py-1.5">Type</th>
                                        <th className="px-3 py-1.5">Treated as</th>
                                        <th className="px-3 py-1.5 text-right">Amount</th>
                                      </tr>
                                    </thead>
                                    <tbody>
                                      {extra.items.map((c) => (
                                        <tr key={String(c.id)} className="border-t border-slate-200 text-ink">
                                          <td className="whitespace-nowrap px-3 py-1.5 font-mono">{c.date}</td>
                                          <td className="px-3 py-1.5">
                                            <div className="font-semibold">{String(c.metadata?.costType || 'Extra cost')}</div>
                                            <div className="text-slate-500">{c.paymentMethod}</div>
                                          </td>
                                          <td className="px-3 py-1.5">
                                            {c.metadata?.capitalize ? (
                                              <span className="text-brand-strong">Added to stock cost</span>
                                            ) : (
                                              <span className="text-warning-ink">Expense</span>
                                            )}
                                          </td>
                                          <td className="whitespace-nowrap px-3 py-1.5 text-right font-mono font-semibold">{formatRWF(Number(c.amount) || 0)}</td>
                                        </tr>
                                      ))}
                                    </tbody>
                                  </table>
                                ) : (
                                  <p className="bg-white px-3 py-3 text-xs text-slate-600">No extra costs yet. Use “Add cost” for transport, loading, security…</p>
                                )}
                                <div className="grid grid-cols-3 border-t border-slate-300 bg-white text-xs">
                                  <div className="border-r border-slate-200 px-3 py-2">
                                    <div className="text-slate-500">Paid to supplier</div>
                                    <div className="font-mono font-semibold">{formatRWF(act.amount)}</div>
                                  </div>
                                  <div className="border-r border-slate-200 px-3 py-2">
                                    <div className="text-slate-500">Extra costs</div>
                                    <div className="font-mono font-semibold">{formatRWF(extraTotal)}</div>
                                  </div>
                                  <div className="bg-brand-soft px-3 py-2">
                                    <div className="text-brand-strong">Total cost</div>
                                    <div className="font-mono font-bold text-brand-strong">{formatRWF(act.amount + extraTotal)}</div>
                                  </div>
                                </div>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                      </Fragment>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Receive payment on a credit sale */}
      {receiving && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center overflow-y-auto bg-slate-950/60 p-4">
          <form onSubmit={handleReceivePayment} className="w-full max-w-lg border border-brand-strong bg-white shadow-modal">
            <div className="flex items-stretch bg-success text-white">
              <div className="flex flex-1 items-center gap-2 px-5 py-3">
                <Coins className="h-5 w-5" />
                <h2 className="font-bold !text-white">Receive payment</h2>
              </div>
              <button type="button" onClick={() => setReceiving(null)} className="cell-btn cell-btn-danger" aria-label="Close">
                <X /> Close
              </button>
            </div>

            <table className="w-full border-b border-slate-300 text-sm">
              <tbody>
                {[
                  ['Customer', receiving.sale.customer || '—'],
                  ['Sale', `${saleHeadline(receiving.sale)}${receiving.sale.invoiceNumber ? ` · ${receiving.sale.invoiceNumber}` : ''}`],
                  ['Sale date', receiving.sale.date],
                  ['Sale total', formatRWF(receiving.total)],
                  ['Already paid', formatRWF(receiving.collected)]
                ].map(([k, v]) => (
                  <tr key={k} className="border-b border-slate-200">
                    <td className="w-36 bg-surface px-4 py-2 text-xs font-semibold text-slate-500">{k}</td>
                    <td className="px-4 py-2 font-medium text-ink">{v}</td>
                  </tr>
                ))}
                <tr>
                  <td className="w-36 bg-warning-soft px-4 py-2 text-xs font-bold text-warning-ink">Still owed</td>
                  <td className="bg-warning-soft px-4 py-2 font-mono text-base font-bold text-warning-ink">{formatRWF(receiving.outstanding)}</td>
                </tr>
              </tbody>
            </table>

            <div className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2">
              <div>
                <label className="accounting-label">Amount received (FRW) <span className="text-rose-600">*</span></label>
                <input
                  type="number"
                  min="1"
                  max={receiving.outstanding}
                  value={receiveAmount}
                  onChange={(e) => setReceiveAmount(e.target.value)}
                  className="accounting-input w-full font-mono font-bold"
                  required
                />
              </div>
              <div>
                <label className="accounting-label">Paid with</label>
                <select value={receiveMethod} onChange={(e) => setReceiveMethod(e.target.value)} className="accounting-select w-full">
                  <option value="Mobile Money">Mobile Money (MTN / Airtel)</option>
                  <option value="Cash">Cash</option>
                  <option value="Bank Transfer">Bank transfer</option>
                  <option value="Cheque">Cheque</option>
                </select>
              </div>
              <div>
                <label className="accounting-label">Date received</label>
                <input
                  type="date"
                  value={receiveDate}
                  max={toLocalInputDate()}
                  onChange={(e) => setReceiveDate(e.target.value)}
                  className="accounting-input w-full"
                />
              </div>
              <div>
                <label className="accounting-label">Reference (optional)</label>
                <input
                  type="text"
                  value={receiveRef}
                  onChange={(e) => setReceiveRef(e.target.value)}
                  placeholder="MoMo / bank reference"
                  className="accounting-input w-full font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 border-t border-slate-400">
              <button type="button" onClick={() => setReceiving(null)} className="cell-btn cell-btn-dark">
                Cancel
              </button>
              <button type="submit" disabled={isSubmittingReceive} className="cell-btn cell-btn-success disabled:opacity-60">
                <Check /> {isSubmittingReceive ? 'Saving…' : 'Record payment'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Pay a supplier for a credit purchase */}
      {paying && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center overflow-y-auto bg-slate-950/60 p-4">
          <form onSubmit={handlePaySupplier} className="w-full max-w-lg border border-brand-strong bg-white shadow-modal">
            <div className="flex items-stretch bg-warning text-white">
              <div className="flex flex-1 items-center gap-2 px-5 py-3">
                <Coins className="h-5 w-5" />
                <h2 className="font-bold !text-white">Pay supplier</h2>
              </div>
              <button type="button" onClick={() => setPaying(null)} className="cell-btn cell-btn-danger" aria-label="Close">
                <X /> Close
              </button>
            </div>

            <table className="w-full border-b border-slate-300 text-sm">
              <tbody>
                {[
                  ['Supplier', paying.purchase.supplier || '—'],
                  ['Bill / invoice', paying.purchase.invoiceRef || '—'],
                  ['Purchase date', paying.purchase.date],
                  ['Bill total', formatRWF(paying.total)],
                  ['Already paid', formatRWF(paying.paid)]
                ].map(([k, v]) => (
                  <tr key={k} className="border-b border-slate-200">
                    <td className="w-36 bg-surface px-4 py-2 text-xs font-semibold text-slate-500">{k}</td>
                    <td className="px-4 py-2 font-medium text-ink">{v}</td>
                  </tr>
                ))}
                <tr>
                  <td className="w-36 bg-danger-soft px-4 py-2 text-xs font-bold text-danger-ink">Still owed</td>
                  <td className="bg-danger-soft px-4 py-2 font-mono text-base font-bold text-danger-ink">{formatRWF(paying.outstanding)}</td>
                </tr>
              </tbody>
            </table>

            <div className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2">
              <div>
                <label className="accounting-label">Amount paid (FRW) <span className="text-rose-600">*</span></label>
                <input
                  type="number"
                  min="1"
                  max={paying.outstanding}
                  value={payAmount}
                  onChange={(e) => setPayAmount(e.target.value)}
                  className="accounting-input w-full font-mono font-bold"
                  required
                />
              </div>
              <div>
                <label className="accounting-label">Paid with</label>
                <select value={payMethod} onChange={(e) => setPayMethod(e.target.value)} className="accounting-select w-full">
                  <option value="Mobile Money">Mobile Money (MTN / Airtel)</option>
                  <option value="Cash">Cash</option>
                  <option value="Bank Transfer">Bank transfer</option>
                  <option value="Cheque">Cheque</option>
                </select>
              </div>
              <div>
                <label className="accounting-label">Date paid</label>
                <input
                  type="date"
                  value={payDate}
                  max={toLocalInputDate()}
                  onChange={(e) => setPayDate(e.target.value)}
                  className="accounting-input w-full"
                />
              </div>
              <div>
                <label className="accounting-label">Reference (optional)</label>
                <input
                  type="text"
                  value={payRef}
                  onChange={(e) => setPayRef(e.target.value)}
                  placeholder="MoMo / bank / voucher ref"
                  className="accounting-input w-full font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 border-t border-slate-400">
              <button type="button" onClick={() => setPaying(null)} className="cell-btn cell-btn-dark">
                Cancel
              </button>
              <button type="submit" disabled={isSubmittingPay} className="cell-btn cell-btn-warning disabled:opacity-60">
                <Check /> {isSubmittingPay ? 'Saving…' : 'Record payment'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal for Creating Master Products */}
      <CreateProductModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onSubmit={async (data) => {
          const newProd = await createProduct(data);
          showToast(`Created new catalog item: "${newProd.name}"`);
        }}
      />

      {/* Modal for Editing Master Products */}
      {editingProduct && (
        <EditProductModal
          isOpen={!!editingProduct}
          product={editingProduct}
          onClose={() => setEditingProduct(null)}
          onSubmit={async (id: string, data: any) => {
            await updateProduct(id, data);
            showToast(`Product updated successfully.`);
          }}
        />
      )}
    </div>
  );
}
