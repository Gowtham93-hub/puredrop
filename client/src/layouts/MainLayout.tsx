import { Outlet } from 'react-router-dom';
import { AnnouncementBar } from '../components/common/AnnouncementBar';
import { CartDrawer } from '../components/common/CartDrawer';
import { Footer } from '../components/common/Footer';
import { Navbar } from '../components/common/Navbar';

export function MainLayout() {
  return (
    <div className="relative min-h-screen flex flex-col">
      {/* Fixed Background Image & Soft Warm Veil */}
      <div
        aria-hidden="true"
        className="fixed inset-0 z-0 bg-cover bg-center bg-no-repeat pointer-events-none"
        style={{ backgroundImage: "url('/images/site-bg.jpg')" }}
      />
      <div
        aria-hidden="true"
        className="fixed inset-0 z-0 bg-[#FFF9F0]/30 pointer-events-none"
      />

      <div className="relative z-10 flex min-h-screen flex-col">
        <AnnouncementBar />
        <Navbar />
        <main className="flex-1">
          <Outlet />
        </main>
        <Footer />
        <CartDrawer />
      </div>
    </div>
  );
}
