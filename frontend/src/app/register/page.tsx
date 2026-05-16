'use client';
import { useAuth } from '@/lib/auth';
import { redirect } from 'next/navigation';

export default function RegisterPage() {
  redirect('/login');
}
