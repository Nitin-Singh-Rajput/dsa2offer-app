import { Outlet } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';

export function DashboardLayout() {
  return (
    <div className="min-h-screen bg-background">
      <Sidebar />
      <Topbar />
      <motion.main
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="ml-[72px] lg:ml-64 pt-16 min-h-screen transition-all duration-200"
      >
        <div className="p-4 lg:p-6">
          <Outlet />
        </div>
      </motion.main>
    </div>
  );
}
