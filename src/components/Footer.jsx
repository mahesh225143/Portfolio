import React from 'react';
import { Heart } from 'lucide-react';

const Footer = () => {
    return (
        <footer className="py-8 bg-white dark:bg-gray-900 border-t border-gray-100 dark:border-gray-800">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row justify-between items-center gap-4">
                <p className="text-gray-600 dark:text-gray-400 text-sm">
                    © {new Date().getFullYear()} Mahesh Kumar Pallagani. All rights reserved.
                </p>
                <p className="text-gray-500 dark:text-gray-500 text-sm flex items-center gap-1">
                    Made with <Heart size={16} className="text-red-500 fill-red-500" /> using React & Tailwind
                </p>
            </div>
        </footer>
    );
};

export default Footer;
