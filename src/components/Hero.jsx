import React from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, Download, Github, Linkedin, Mail } from 'lucide-react';
import { portfolioData } from '../data/portfolio';

const Hero = () => {
    const { name, role, tagline, bio, social } = portfolioData.personalInfo;

    return (
        <section id="home" className="min-h-screen flex items-center justify-center pt-16 relative overflow-hidden">
            {/* Background Elements */}
            <div className="absolute top-0 left-0 w-full h-full overflow-hidden -z-10">
                <div className="absolute top-[-10%] right-[-5%] w-96 h-96 bg-primary/10 rounded-full blur-3xl"></div>
                <div className="absolute bottom-[-10%] left-[-5%] w-96 h-96 bg-secondary/10 rounded-full blur-3xl"></div>
            </div>

            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
                <div className="flex flex-col md:flex-row items-center justify-between gap-12">
                    <motion.div
                        initial={{ opacity: 0, x: -50 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ duration: 0.5 }}
                        className="flex-1 text-center md:text-left"
                    >
                        <span className="inline-block py-1 px-3 rounded-full bg-primary/10 text-primary text-sm font-medium mb-4">
                            {role}
                        </span>
                        <h1 className="text-4xl md:text-6xl font-bold text-gray-900 dark:text-white mb-4">
                            Hi, I'm <span className="text-primary">{name}</span>
                        </h1>
                        <h2 className="text-2xl md:text-3xl font-semibold text-gray-600 dark:text-gray-300 mb-6">
                            {tagline}
                        </h2>
                        <p className="text-lg text-gray-600 dark:text-gray-400 mb-8 max-w-2xl mx-auto md:mx-0 leading-relaxed">
                            {bio}
                        </p>

                        <div className="flex flex-col sm:flex-row items-center gap-4 justify-center md:justify-start">
                            <a
                                href="#projects"
                                className="px-8 py-3 rounded-full bg-primary text-white font-medium hover:bg-blue-600 transition-colors flex items-center gap-2 shadow-lg shadow-primary/25"
                            >
                                View Work <ArrowRight size={20} />
                            </a>
                            <a
                                href="/resume.pdf" // Placeholder path
                                className="px-8 py-3 rounded-full bg-white dark:bg-gray-800 text-gray-900 dark:text-white border border-gray-200 dark:border-gray-700 font-medium hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors flex items-center gap-2"
                            >
                                Download CV <Download size={20} />
                            </a>
                        </div>

                        <div className="mt-8 flex items-center gap-6 justify-center md:justify-start text-gray-500 dark:text-gray-400">
                            <a href={social.github} target="_blank" rel="noopener noreferrer" className="hover:text-primary transition-colors">
                                <Github size={24} />
                            </a>
                            <a href={social.linkedin} target="_blank" rel="noopener noreferrer" className="hover:text-primary transition-colors">
                                <Linkedin size={24} />
                            </a>
                            <a href={`mailto:${portfolioData.personalInfo.email}`} className="hover:text-primary transition-colors">
                                <Mail size={24} />
                            </a>
                        </div>
                    </motion.div>

                    {/* Optional: Add an image or abstract graphic here */}
                    <motion.div
                        initial={{ opacity: 0, scale: 0.8 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ duration: 0.5, delay: 0.2 }}
                        className="flex-1 relative hidden md:block"
                    >
                        <div className="relative w-80 h-80 mx-auto">
                            <div className="absolute inset-0 bg-gradient-to-tr from-primary to-secondary rounded-2xl rotate-6 opacity-20 animate-pulse"></div>
                            <div className="absolute inset-0 bg-white dark:bg-gray-800 rounded-2xl shadow-2xl flex items-center justify-center border border-gray-100 dark:border-gray-700">
                                <span className="text-6xl">💻</span>
                            </div>
                        </div>
                    </motion.div>
                </div>
            </div>
        </section>
    );
};

export default Hero;
