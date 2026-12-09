import React, { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { Button } from '../components/ui/button';
import { Card } from '../components/ui/card';
import { Input } from '../components/ui/input';
import { getErrorMessage } from '../services/api';
import { authService } from '../services/auth.service';

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';
  const navigate = useNavigate();

  const [password, setPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const msg = await authService.resetPassword(token, password);
      toast.success(msg);
      navigate('/login');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-14">
      <Card className="p-7 space-y-5">
        <div className="text-center space-y-1">
          <h1 className="font-display text-3xl font-bold text-[#243B2A]">Reset Password</h1>
          <p className="text-sm text-[#76533A]">Choose a strong new password</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            type="password"
            required
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="New password (min 8 chars)"
          />
          <Button type="submit" variant="forest" className="w-full" disabled={isSubmitting || !token}>
            {isSubmitting ? 'Resetting...' : 'Update Password'}
          </Button>
        </form>
      </Card>
    </div>
  );
}
