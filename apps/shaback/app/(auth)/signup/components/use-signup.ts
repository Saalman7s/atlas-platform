import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { useTranslation } from 'react-i18next';
import { useAuthStore } from '@/store/authStore';
import api from '@/lib/axios';
import { getSignupSchema, SignupSchemaType } from '../../forms/signup-schema';

export function useSignup() {
  const { t } = useTranslation();
  const router = useRouter();
  const searchParams = useSearchParams();
  const phone = searchParams.get('phone') || '';
  const refCode = searchParams.get('ref') || '';

  const [passwordVisible, setPasswordVisible] = useState(false);
  const [passwordConfirmationVisible, setPasswordConfirmationVisible] =
    useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Avatar upload states
  const fileInputRef = useRef<HTMLInputElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [cropOpen, setCropOpen] = useState(false);
  const [srcDataUrl, setSrcDataUrl] = useState<string | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [cropBox, setCropBox] = useState({ x: 0, y: 0, size: 150 });
  const dragStart = useRef<{ mx: number; my: number; ox: number; oy: number } | null>(
    null,
  );

  const { user, token } = useAuthStore();

  const form = useForm<SignupSchemaType>({
    resolver: zodResolver(getSignupSchema(t)),
    defaultValues: {
      first_name: '',
      last_name: '',
      password: '',
      password_confirmation: '',
      referralCode: refCode,
    },
  });

  // Redirect if not authenticated or no phone
  useEffect(() => {
    if (!token || !user || !phone) {
      router.push('/signin');
    }
  }, [token, user, phone, router]);

  // Avatar crop handlers
  const onImgLoad = useCallback((e: React.SyntheticEvent<HTMLImageElement>) => {
    const img = e.currentTarget;
    imgRef.current = img;
    const size = Math.min(img.clientWidth, img.clientHeight);
    const x = (img.clientWidth - size) / 2;
    const y = (img.clientHeight - size) / 2;
    setCropBox({ x, y, size });
  }, []);

  function onMouseMove(e: MouseEvent) {
    if (!dragStart.current || !imgRef.current) return;
    const img = imgRef.current;
    const dx = e.clientX - dragStart.current.mx;
    const dy = e.clientY - dragStart.current.my;
    let nx = dragStart.current.ox + dx;
    let ny = dragStart.current.oy + dy;
    nx = Math.max(0, Math.min(nx, img.clientWidth - cropBox.size));
    ny = Math.max(0, Math.min(ny, img.clientHeight - cropBox.size));
    setCropBox((prev) => ({ ...prev, x: nx, y: ny }));
  }

  function onMouseUp() {
    dragStart.current = null;
    window.removeEventListener('mousemove', onMouseMove as any);
    window.removeEventListener('mouseup', onMouseUp);
  }

  function onMouseDown(e: React.MouseEvent) {
    e.preventDefault();
    dragStart.current = { mx: e.clientX, my: e.clientY, ox: cropBox.x, oy: cropBox.y };
    window.addEventListener('mousemove', onMouseMove as any);
    window.addEventListener('mouseup', onMouseUp);
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast.error(t('auth.signup.messages.invalidImageFile'));
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error(t('auth.signup.messages.imageTooLarge'));
      return;
    }

    const reader = new FileReader();
    reader.onload = (ev) => {
      setSrcDataUrl(ev.target?.result as string);
      setCropOpen(true);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  }

  async function handleCropConfirm() {
    if (!imgRef.current || !srcDataUrl) return;
    const img = imgRef.current;
    const scaleX = img.naturalWidth / img.clientWidth;
    const scaleY = img.naturalHeight / img.clientHeight;

    const canvas = canvasRef.current!;
    canvas.width = 300;
    canvas.height = 300;
    const ctx = canvas.getContext('2d')!;

    const naturalImage = new window.Image();
    naturalImage.src = srcDataUrl;
    await new Promise((res) => {
      naturalImage.onload = res;
    });

    ctx.drawImage(
      naturalImage,
      cropBox.x * scaleX,
      cropBox.y * scaleY,
      cropBox.size * scaleX,
      cropBox.size * scaleY,
      0,
      0,
      300,
      300,
    );

    canvas.toBlob(
      (blob) => {
        if (blob) {
          const url = URL.createObjectURL(blob);
          setAvatarPreview(url);
          setCropOpen(false);
          setSrcDataUrl(null);
        }
      },
      'image/jpeg',
      0.92,
    );
  }

  const handleRemoveAvatar = () => {
    setAvatarPreview(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleCropCancel = () => {
    setCropOpen(false);
    setSrcDataUrl(null);
  };

  const onSubmit = async (values: SignupSchemaType) => {
    setIsProcessing(true);
    setError(null);

    try {
      // Step 1: Update profile info
      const profileData = {
        first_name: values.first_name,
        last_name: values.last_name || undefined,
      };

      const { data: updatedUser } = await api.put('/api/v1/account/profile', profileData);

      // Step 2: Set password
      await api.post('/api/v1/auth/password/set', {
        password: values.password,
      });

      // Step 3: Upload avatar if provided
      let finalAvatarUrl = updatedUser.avatar_url;
      if (avatarPreview && canvasRef.current) {
        const blob = await new Promise<Blob | null>((resolve) =>
          canvasRef.current!.toBlob(resolve, 'image/jpeg', 0.92),
        );
        if (blob) {
          const formData = new FormData();
          formData.append('file', blob, 'avatar.jpg');
          const { data: avatarData } = await api.post('/api/v1/account/avatar', formData);
          finalAvatarUrl = avatarData.avatar_url;
        }
      }

      // Step 4: Apply referral code if provided
      if (values.referralCode) {
        try {
          await api.post('/api/v1/referrals/apply', {
            code: values.referralCode,
          });
        } catch (refErr) {
          console.error('Referral code error:', refErr);
        }
      }

      // Step 5: Fetch fresh user data from server to ensure everything is synced
      const { data: freshUserData } = await api.get('/api/v1/account/profile');

      localStorage.setItem('user', JSON.stringify(freshUserData));
      useAuthStore.setState({
        user: freshUserData,
        avatarVersion: Date.now(), // Force avatar refresh
      });

      toast.success(t('auth.signup.messages.success'));

      // Force a full page reload to ensure all components get updated user data
      window.location.href = '/dashboard';
    } catch (err: any) {
      const errorMessage = err?.response?.data?.detail || t('auth.signup.messages.error');
      setError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setIsProcessing(false);
    }
  };

  return {
    t,
    form,
    error,
    isProcessing,
    passwordVisible,
    setPasswordVisible,
    passwordConfirmationVisible,
    setPasswordConfirmationVisible,
    fileInputRef,
    canvasRef,
    imgRef,
    cropOpen,
    srcDataUrl,
    avatarPreview,
    cropBox,
    onImgLoad,
    onMouseDown,
    handleFileChange,
    handleCropConfirm,
    handleCropCancel,
    handleRemoveAvatar,
    onSubmit,
  };
}
