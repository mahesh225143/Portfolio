import React from 'react';
import { motion } from 'framer-motion';
import { Briefcase, Calendar } from 'lucide-react';
import Section from './Section';
import { portfolioData } from '../data/portfolio';

const Experience = () => {
    const { experience } = portfolioData;

    return (
        <Section id="experience" title="Work Experience" subtitle="My professional career journey">
            <div className="relative max-w-4xl mx-auto">
                {/* Vertical Line */}
                <div className="absolute left-0 md:left-1/2 transform md:-translate-x-1/2 top-0 h-full w-0.5 bg-gray-200 dark:bg-gray-700"></div>

                <div className="space-y-12">
                    {experience.map((exp, index) => (
                        <motion.div
                            key={exp.id}
                            initial={{ opacity: 0, y: 20 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true }}
                            transition={{ duration: 0.5 }}
                            className={`relative flex flex-col md:flex-row gap-8 ${index % 2 === 0 ? 'md:flex-row-reverse' : ''
                                }`}
                        >
                            {/* Timeline Dot */}
                            <div className="absolute left-[-5px] md:left-1/2 transform md:-translate-x-1/2 top-0 w-3 h-3 bg-primary rounded-full border-4 border-white dark:border-dark z-10"></div>

                            {/* Content Card */}
                            <div className="flex-1 ml-6 md:ml-0">
                                <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 hover:shadow-md transition-shadow">
                                    <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-4 gap-2">
                                        <h3 className="text-xl font-bold text-gray-900 dark:text-white">
                                            {exp.role}
                                        </h3>
                                        <span className="flex items-center text-sm text-gray-500 dark:text-gray-400 bg-gray-100 dark:bg-gray-700 px-3 py-1 rounded-full w-fit">
                                            <Calendar size={14} className="mr-2" />
                                            {exp.period}
                                        </span>
                                    </div>
                                    <h4 className="text-lg font-semibold text-primary mb-4 flex items-center gap-2">
                                        <Briefcase size={18} />
                                        {exp.company}
                                    </h4>
                                    <p className="text-gray-600 dark:text-gray-300 mb-4">
                                        {exp.description}
                                    </p>
                                    <ul className="space-y-2">
                                        {exp.achievements.map((achievement, i) => (
                                            <li key={i} className="flex items-start text-gray-600 dark:text-gray-400 text-sm">
                                                <span className="mr-2 mt-1.5 w-1.5 h-1.5 bg-secondary rounded-full flex-shrink-0"></span>
                                                {achievement}
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            </div>

                            {/* Empty Space for alternate side */}
                            <div className="hidden md:block flex-1"></div>
                        </motion.div>
                    ))}
                </div>
            </div>
        </Section>
    );
};

export default Experience;
