import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Button } from '../components/ui/button';
import { Card } from '../components/ui/card';
import { Input } from '../components/ui/input';
import { useAuth } from '../contexts/AuthContext';
import { getErrorMessage } from '../services/api';

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '' });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      await register(form);
      toast.success('Welcome to PUREDROP! Your account has been created.');
      navigate('/');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Registration failed'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-14">
      <Card className="p-7 space-y-6">
        <div className="text-center space-y-1">
          <h1 className="font-display text-3xl font-bold text-[#243B2A]">Create Account</h1>
          <p className="text-sm text-[#76533A]">Join PUREDROP for fresh mill-direct oils</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[#243B2A]">Full Name</label>
            <Input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g. Arun Kumar"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[#243B2A]">Email Address</label>
            <Input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="you@example.com"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[#243B2A]">Mobile Number</label>
            <Input
              required
              pattern="[6-9][0-9]{9}"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              placeholder="10-digit Indian mobile number"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[#243B2A]">Password</label>
            <Input
              type="password"
              required
              minLength={8}
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              placeholder="Min 8 chars, include letter & number"
            />
          </div>
          <Button type="submit" variant="forest" className="w-full" disabled={isSubmitting}>
            {isSubmitting ? 'Creating Account...' : 'Register'}
          </Button>
        </form>

        <p className="text-center text-sm text-[#76533A]">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-[#596B36] hover:underline">
            Sign In
          </Link>
        </p>
      </Card>
    </div>
  );
}
