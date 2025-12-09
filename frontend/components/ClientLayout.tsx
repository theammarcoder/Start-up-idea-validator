'use client';

import { usePathname } from 'next/navigation';
import Navbar from './Navbar';
import Footer from './Footer';
import { ToastProvider } from './ToastProvider';

import { Toaster } from 'react-hot-toast';

export default function ClientLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    const pathname = usePathname();
    const isAdminPage = pathname?.startsWith('/admin');

    return (
        <ToastProvider>
            <Toaster position="top-right" />
            {!isAdminPage && <Navbar />}
            <div className={`min-h-screen flex flex-col ${isAdminPage ? '' : ''}`}>
                <main className="flex-grow">
                    {children}
                </main>
                {!isAdminPage && <Footer />}
            </div>
        </ToastProvider>
    );
}
