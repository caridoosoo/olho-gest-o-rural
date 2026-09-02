import React from 'react';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { AuthService } from '@/lib/services/auth.service';
import { ProfileForm } from '@/components/dashboard/profile/profile-form';
import { PulseHeader } from '@/components/dashboard/olho';
export const metadata = { title: 'Perfil e segurança | OLHO Gestão Rural', description: 'Dados cadastrais e segurança da conta.' };
export default async function PerfilPage() { const supabase = await createClient(); const { data: { user }, error } = await supabase.auth.getUser(); if (error || !user) redirect('/login?next=/dashboard/perfil'); const profile = await new AuthService(supabase).getCurrentProfile(); return <div className="mx-auto max-w-[1080px] space-y-7"><PulseHeader eyebrow="Conta · segurança e acesso" title="Perfil e segurança" context="Mantenha seus dados de identificação e credenciais atualizados." /><ProfileForm userEmail={user.email || ''} profile={profile} /></div>; }
