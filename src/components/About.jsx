import React from 'react';
import { motion } from 'framer-motion';
import { BookOpen, Award } from 'lucide-react';
import Section from './Section';
import { portfolioData } from '../data/portfolio';

const About = () => {
    const { bio } = portfolioData.personalInfo;
    const { education, certifications } = portfolioData;

    return (
        <Section id="about" title="About Me" subtitle="Get to know my background and journey">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-12 items-start">
                {/* Bio Column */}
                <motion.div
                    initial={{ opacity: 0, x: -20 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.5 }}
                >
                    <h3 className="text-2xl font-semibold text-gray-900 dark:text-white mb-6">
                        My Journey
                    </h3>
                    <p className="text-lg text-gray-600 dark:text-gray-400 leading-relaxed mb-6">
                        {bio}
                    </p>
                    <p className="text-lg text-gray-600 dark:text-gray-400 leading-relaxed">
                        I am constantly learning and evolving, staying up-to-date with the latest trends in web development. My goal is to build applications that are not only functional but also provide an exceptional user experience.
                    </p>
                </motion.div>

                {/* Education & Certs Column */}
                <motion.div
                    initial={{ opacity: 0, x: 20 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.5, delay: 0.2 }}
                    className="space-y-8"
                >
                    <div>
                        <h3 className="text-2xl font-semibold text-gray-900 dark:text-white mb-6 flex items-center gap-2">
                            <BookOpen className="text-primary" /> Education
                        </h3>
                        <div className="space-y-6">
                            {education.map((edu) => (
                                <div key={edu.id} className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700">
                                    <div className="flex justify-between items-start mb-2">
                                        <h4 className="text-lg font-bold text-gray-900 dark:text-white">{edu.institution}</h4>
                                        <span className="text-sm text-primary font-medium bg-primary/10 px-3 py-1 rounded-full">
                                            {edu.period}
                                        </span>
                                    </div>
                                    <p className="text-gray-600 dark:text-gray-300 font-medium">{edu.degree}</p>
                                    <p className="text-gray-500 dark:text-gray-400 text-sm mt-2">{edu.score}</p>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div>
                        <h3 className="text-2xl font-semibold text-gray-900 dark:text-white mb-6 flex items-center gap-2">
                            <Award className="text-primary" /> Certifications
                        </h3>
                        <div className="flex flex-wrap gap-3">
                            {certifications.map((cert, index) => (
                                <span
                                    key={index}
                                    className="px-4 py-2 rounded-lg bg-secondary/10 text-secondary font-medium border border-secondary/20"
                                >
                                    {cert}
                                </span>
                            ))}
                        </div>
                    </div>
                </motion.div>
            </div>
        </Section>
    );
};

export default About;
