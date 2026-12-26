'use client';

import {useAccount} from '@/lib/account';
import React from 'react';
import { motion } from 'framer-motion';
import { Shield, User, Mail, Lock, ChevronRight } from 'lucide-react';
import Link from 'next/link';

export default function SignupPage() {
    const {submit,busy,error}=useAccount('signup');
    return (
        <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-6">
            <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="w-full max-w-sm space-y-8 bg-slate-900/50 p-10 rounded-[2.5rem] border border-slate-800 backdrop-blur-xl"
            >
                <div className="text-center space-y-2">
                    <div className="mx-auto w-16 h-16 bg-blue-600 rounded-2xl flex items-center justify-center text-white mb-4 shadow-lg shadow-blue-500/20">
                        <Shield size={32} />
                    </div>
                    <h2 className="text-3xl font-black text-white tracking-tight">Create Account</h2>
                    <p className="text-slate-500 text-sm">Join the protective health network</p>
                </div>

                <form onSubmit={submit} className="space-y-4">
                    <div className="space-y-2">
                        <label className="text-xs font-bold text-slate-500 uppercase tracking-widest ml-1">Full Name</label>
                        <div className="relative">
                            <User className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" size={18} />
                            <input
                                name="name" required maxLength={100} type="text"
                                placeholder="John Doe"
                                className="w-full bg-slate-950 border border-slate-800 rounded-2xl py-4 pl-12 pr-4 text-white placeholder:text-slate-700 focus:ring-2 focus:ring-blue-500 transition-all outline-none"
                            />
                        </div>
                    </div>

                    <div className="space-y-2">
                        <label className="text-xs font-bold text-slate-500 uppercase tracking-widest ml-1">Email</label>
                        <div className="relative">
                            <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" size={18} />
                            <input
                                name="email" required type="email"
                                placeholder="john@example.com"
                                className="w-full bg-slate-950 border border-slate-800 rounded-2xl py-4 pl-12 pr-4 text-white placeholder:text-slate-700 focus:ring-2 focus:ring-blue-500 transition-all outline-none"
                            />
                        </div>
                    </div>

                    <div className="space-y-2">
                        <label className="text-xs font-bold text-slate-500 uppercase tracking-widest ml-1">Password</label>
                        <div className="relative">
                            <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" size={18} />
                            <input
                                name="password" required minLength={12} maxLength={128} type="password"
                                placeholder="••••••••"
                                className="w-full bg-slate-950 border border-slate-800 rounded-2xl py-4 pl-12 pr-4 text-white placeholder:text-slate-700 focus:ring-2 focus:ring-blue-500 transition-all outline-none"
                            />
                        </div>
                    </div>

                    <p className="text-sm text-slate-300">Demo accounts only. Use a unique password of 12–128 characters.</p>
                    {error && <p role="alert" className="text-rose-300">{error}</p>}
                    <button disabled={busy} className="w-full bg-emerald-600 hover:bg-emerald-700 text-white py-4 rounded-2xl font-bold flex items-center justify-center gap-2 transition-all shadow-lg shadow-emerald-500/20 mt-4">
                        Join Now <ChevronRight size={20} />
                    </button>
                </form>

                <p className="text-center text-slate-500 text-sm">
                    Already have an account? <Link href="/login" className="text-blue-500 font-bold hover:underline">Sign In</Link>
                </p>
            </motion.div>
        </div>
    );
}
