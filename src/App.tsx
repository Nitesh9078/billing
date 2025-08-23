
import React, { useState, useEffect, useCallback } from 'react';
import MainPage from './components/MainPage';
import AuthPage from './components/AuthPage';
import SetPasswordPage from './components/SetPasswordPage';
import DashboardLayout from './components/dashboard/DashboardLayout';
import CreateInvoicePage from './components/invoice-creation/CreateInvoicePage';
import firebase, { auth, db } from './firebase';
import type { Invoice, Client, Expense, InvoiceTemplate, UserProfile, SavedInvoiceItem, InventoryItem, InventoryActivity, DashboardComponent } from './types';


type Page = 'main' | 'auth' | 'dashboard' | 'create-invoice' | 'set-password';

const App: React.FC = () => {
  const [currentPage, setCurrentPage] = useState<Page>('main');
  const [user, setUser] = useState<firebase.User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  // Lifted state from DashboardLayout
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [inventoryActivity, setInventoryActivity] = useState<InventoryActivity[]>([]);
  const [templates, setTemplates] = useState<InvoiceTemplate[]>([]);
  const [savedItems, setSavedItems] = useState<SavedInvoiceItem[]>([]);
  const [invoiceToEdit, setInvoiceToEdit] = useState<Invoice | null>(null);
  const [activeDashboardComponent, setActiveDashboardComponent] = useState<DashboardComponent>('Dashboard');
  const [returnToComponent, setReturnToComponent] = useState<DashboardComponent>('Dashboard');


  useEffect(() => {
    try {
      const storedTemplates = localStorage.getItem('invoiceTemplates');
      if (storedTemplates) {
        setTemplates(JSON.parse(storedTemplates));
      }
    } catch (error) {
      console.error("Failed to load templates from localStorage", error);
    }

    let unsubscribeProfile: (() => void) | null = null;
    let unsubscribeClients: (() => void) | null = null;
    let unsubscribeExpenses: (() => void) | null = null;
    let unsubscribeInvoices: (() => void) | null = null;
    let unsubscribeSavedItems: (() => void) | null = null;
    let unsubscribeInventory: (() => void) | null = null;
    let unsubscribeInventoryActivity: (() => void) | null = null;

    const unsubscribeAuth = auth.onAuthStateChanged((user) => {
      // Clean up previous listeners if they exist
      if (unsubscribeProfile) unsubscribeProfile();
      if (unsubscribeClients) unsubscribeClients();
      if (unsubscribeExpenses) unsubscribeExpenses();
      if (unsubscribeInvoices) unsubscribeInvoices();
      if (unsubscribeSavedItems) unsubscribeSavedItems();
      if (unsubscribeInventory) unsubscribeInventory();
      if (unsubscribeInventoryActivity) unsubscribeInventoryActivity();
      
      setUser(user);

      if (user) {
        // User profile listener
        const userDocRef = db.collection('users').doc(user.uid);
        unsubscribeProfile = userDocRef.onSnapshot((userDoc) => {
          if (userDoc.exists) {
            const profile = userDoc.data() as UserProfile;
            setUserProfile(profile);

            // Check if user signed up with Google only and hasn't been prompted for password
            const isGoogleOnly = user.providerData.length === 1 && user.providerData[0]?.providerId === 'google.com';
            if (isGoogleOnly && !profile.promptedForPassword) {
                setCurrentPage('set-password');
                setLoading(false);
                return; // Stop further execution to show the set-password page
            }
          } else {
            setUserProfile({
              uid: user.uid,
              displayName: user.displayName || 'User',
              email: user.email || '',
              firstName: user.displayName?.split(' ')[0] || 'User',
              lastName: user.displayName?.split(' ')[1] || '',
              phone: '',
              countryCode: '',
              gstin: '',
              createdAt: new Date(),
              companyLogo: '',
              address: '',
              slogan: '',
            });
          }

          if (currentPage === 'auth' || currentPage === 'set-password') {
            setCurrentPage('dashboard');
          }
          setLoading(false);
        }, (error) => {
          console.error("Error fetching user profile:", error);
           setUserProfile({
            uid: user.uid,
            displayName: user.displayName || 'User',
            email: user.email || '',
            firstName: user.displayName?.split(' ')[0] || 'User',
            lastName: user.displayName?.split(' ')[1] || '',
            phone: '',
            countryCode: '',
            gstin: '',
            createdAt: new Date(),
            companyLogo: '',
            address: '',
            slogan: '',
          });
          if (currentPage === 'auth') {
            setCurrentPage('dashboard');
          }
          setLoading(false);
        });

        // Invoices subcollection listener
        const invoicesCollectionRef = db.collection('users').doc(user.uid).collection('invoices').orderBy('issueDate', 'desc');
        unsubscribeInvoices = invoicesCollectionRef.onSnapshot((snapshot) => {
            const invoicesData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Invoice));

            // Automatically update status of overdue invoices
            const today = new Date();
            today.setHours(0, 0, 0, 0);

            const batch = db.batch();
            let madeUpdates = false;

            const processedInvoices = invoicesData.map(invoice => {
                if (invoice.status === 'Paid') {
                    return invoice; // Don't touch paid invoices
                }

                const issueDate = new Date(`${invoice.issueDate}T00:00:00`);
                const dueDate = new Date(`${invoice.dueDate}T00:00:00`);
                
                // An invoice is overdue if its due date is in the past,
                // or if its due date is the same as the issue date (due on receipt) and that date has passed.
                const isOverdue = dueDate < today || (dueDate.getTime() === issueDate.getTime() && issueDate <= today);
                const newStatus = isOverdue ? 'Overdue' : 'Pending';

                if (invoice.status !== newStatus) {
                    const invoiceRef = db.collection('users').doc(user!.uid).collection('invoices').doc(invoice.id);
                    batch.update(invoiceRef, { status: newStatus });
                    madeUpdates = true;
                    return { ...invoice, status: newStatus as 'Pending' | 'Overdue' };
                }
                
                return invoice;
            });

            if (madeUpdates) {
                batch.commit().catch(error => {
                    console.error("Error batch updating invoice statuses:", error);
                });
            }

            setInvoices(processedInvoices);
        }, (error) => {
            console.error("Error fetching invoices:", error);
        });

        // Clients subcollection listener
        const clientsCollectionRef = db.collection('users').doc(user.uid).collection('clients');
        unsubscribeClients = clientsCollectionRef.onSnapshot((snapshot) => {
            const clientsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Client));
            setClients(clientsData);
        }, (error) => {
            console.error("Error fetching clients:", error);
        });
        
        // Expenses subcollection listener
        const expensesCollectionRef = db.collection('users').doc(user.uid).collection('expenses');
        unsubscribeExpenses = expensesCollectionRef.orderBy('date', 'desc').onSnapshot((snapshot) => {
            const expensesData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Expense));
            setExpenses(expensesData);
        }, (error) => {
            console.error("Error fetching expenses:", error);
        });
        
        // Saved Invoice Items subcollection listener
        const savedItemsCollectionRef = db.collection('users').doc(user.uid).collection('invoiceItems').orderBy('description');
        unsubscribeSavedItems = savedItemsCollectionRef.onSnapshot((snapshot) => {
            const itemsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as SavedInvoiceItem));
            setSavedItems(itemsData);
        }, (error) => {
            console.error("Error fetching saved invoice items:", error);
        });

        // Inventory subcollection listener
        const inventoryCollectionRef = db.collection('users').doc(user.uid).collection('inventory').orderBy('dateOfProduction', 'desc');
        unsubscribeInventory = inventoryCollectionRef.onSnapshot((snapshot) => {
            const inventoryData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as InventoryItem));
            setInventory(inventoryData);
        }, (error) => {
            console.error("Error fetching inventory:", error);
        });

        // Inventory Activity listener
        const inventoryActivityCollectionRef = db.collection('users').doc(user.uid).collection('inventoryActivity').orderBy('date', 'desc');
        unsubscribeInventoryActivity = inventoryActivityCollectionRef.onSnapshot((snapshot) => {
            const activityData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as InventoryActivity));
            setInventoryActivity(activityData);
        }, (error) => {
            console.error("Error fetching inventory activity:", error);
        });


      } else {
        // User is logged out
        setUserProfile(null);
        setInvoices([]);
        setClients([]);
        setExpenses([]);
        setSavedItems([]);
        setInventory([]);
        setInventoryActivity([]);
        if ((currentPage === 'dashboard' || currentPage === 'create-invoice' || currentPage === 'set-password')) {
          setCurrentPage('main');
        }
        setLoading(false);
      }
    });

    return () => {
        unsubscribeAuth();
        if (unsubscribeProfile) unsubscribeProfile();
        if (unsubscribeClients) unsubscribeClients();
        if (unsubscribeExpenses) unsubscribeExpenses();
        if (unsubscribeInvoices) unsubscribeInvoices();
        if (unsubscribeSavedItems) unsubscribeSavedItems();
        if (unsubscribeInventory) unsubscribeInventory();
        if (unsubscribeInventoryActivity) unsubscribeInventoryActivity();
    };
  }, [currentPage]);
  
  // Save templates to localStorage whenever they change
  useEffect(() => {
    try {
      localStorage.setItem('invoiceTemplates', JSON.stringify(templates));
    } catch (error) {
      console.error("Failed to save templates to localStorage", error);
    }
  }, [templates]);

  const navigateTo = useCallback((page: Page) => {
    setCurrentPage(page);
    window.scrollTo(0, 0);
  }, []);

  const handleLogout = () => {
    auth.signOut();
    navigateTo('main');
  };

  const handlePasswordSetOrSkipped = async () => {
    if (user) {
        try {
            await db.collection('users').doc(user.uid).update({ promptedForPassword: true });
        } catch (error) {
            console.error("Error updating promptedForPassword flag:", error);
        }
    }
    navigateTo('dashboard');
  };

    const handleSaveInvoice = async (invoiceData: Omit<Invoice, 'id' | 'status'>, id?: string) => {
        if (!user) return;

        try {
            const today = new Date();
            today.setHours(0, 0, 0, 0);
            const dueDate = new Date(`${invoiceData.dueDate}T00:00:00`);

            if (id) {
                // Update existing invoice. The invoiceData is the complete updated form data.
                // Status is not part of the form, so it won't be in invoiceData. It will be preserved.
                // The onSnapshot listener will automatically re-evaluate the status if needed.
                await db.collection('users').doc(user.uid).collection('invoices').doc(id).update(invoiceData);
            } else {
                // Add new invoice
                const issueDate = new Date(`${invoiceData.issueDate}T00:00:00`);
                const isOverdue = (dueDate < today || (dueDate.getTime() === issueDate.getTime() && issueDate <= today));
                
                const newInvoicePayload: Omit<Invoice, 'id'> = {
                    ...invoiceData,
                    status: isOverdue ? 'Overdue' : 'Pending'
                };
                await db.collection('users').doc(user.uid).collection('invoices').add(newInvoicePayload);
            }

            // Save new item descriptions in the background
            const uniqueNewDescriptions = [...new Set(invoiceData.items.map(item => item.description.trim()).filter(Boolean))]
                .filter(desc => !savedItems.some(savedItem => savedItem.description.toLowerCase() === desc.toLowerCase()));

            if (uniqueNewDescriptions.length > 0) {
                const batch = db.batch();
                const itemsCollectionRef = db.collection('users').doc(user.uid).collection('invoiceItems');
                uniqueNewDescriptions.forEach(desc => {
                    const newDocRef = itemsCollectionRef.doc();
                    batch.set(newDocRef, {
                        description: desc,
                        createdAt: firebase.firestore.FieldValue.serverTimestamp()
                    });
                });
                batch.commit().catch(err => {
                    console.error("Error batch saving new invoice items:", err);
                });
            }

            setActiveDashboardComponent(returnToComponent);
            navigateTo('dashboard');
            setInvoiceToEdit(null);
        } catch (error) {
            console.error("Error saving invoice:", error);
        }
    };

    const handleUpdateInvoiceStatus = async (invoiceId: string, status: 'Paid' | 'Pending' | 'Overdue', paymentReceipt?: string) => {
        if (!user) return;
        try {
            const updateData: { status: string; paymentReceipt?: string } = { status };
            if (paymentReceipt) {
                updateData.paymentReceipt = paymentReceipt;
            }
            await db.collection('users').doc(user.uid).collection('invoices').doc(invoiceId).update(updateData);
        } catch (error) {
            console.error("Error updating invoice status:", error);
        }
    };
    
    const handleNavigateToCreateInvoice = () => {
        setInvoiceToEdit(null);
        setReturnToComponent(activeDashboardComponent);
        navigateTo('create-invoice');
    };

    const handleEditInvoice = (invoice: Invoice) => {
        setInvoiceToEdit(invoice);
        setReturnToComponent('Invoices');
        navigateTo('create-invoice');
    };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background-gray">
        <svg className="animate-spin h-10 w-10 text-primary-blue" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
        </svg>
      </div>
    );
  }

  if (currentPage === 'auth' && !user) {
    return <AuthPage onNavigate={() => navigateTo('main')} />;
  }
  
  if (currentPage === 'set-password' && user) {
    return <SetPasswordPage onComplete={handlePasswordSetOrSkipped} />;
  }

  if (currentPage === 'create-invoice' && user) {
    return <CreateInvoicePage 
              clients={clients}
              onSaveInvoice={handleSaveInvoice}
              onCancel={() => { 
                  setInvoiceToEdit(null); 
                  setActiveDashboardComponent(returnToComponent);
                  navigateTo('dashboard'); 
              }}
              templates={templates}
              setTemplates={setTemplates}
              userProfile={userProfile}
              invoiceToEdit={invoiceToEdit}
              savedItems={savedItems}
            />;
  }

  if (currentPage === 'dashboard' && user) {
    return <DashboardLayout 
              user={user} 
              userProfile={userProfile}
              handleLogout={handleLogout} 
              handleNavigateToCreateInvoice={handleNavigateToCreateInvoice}
              handleEditInvoice={handleEditInvoice}
              handleUpdateInvoiceStatus={handleUpdateInvoiceStatus}
              invoices={invoices}
              clients={clients}
              expenses={expenses}
              inventory={inventory}
              inventoryActivity={inventoryActivity}
              activeComponent={activeDashboardComponent}
              setActiveComponent={setActiveDashboardComponent}
            />;
  }

  return <MainPage 
    user={user} 
    onNavigateAuth={!user ? () => navigateTo('auth') : undefined}
    onNavigateDashboard={user ? () => navigateTo('dashboard') : undefined}
    handleLogout={handleLogout} 
  />;
};

export default App;
