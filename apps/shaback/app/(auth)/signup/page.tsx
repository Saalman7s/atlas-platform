'use client';

import { Suspense } from 'react';
import Link from 'next/link';
import { AlertCircle, LoaderCircleIcon } from 'lucide-react';
import { Alert, AlertIcon, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Form } from '@/components/ui/form';
import { RiErrorWarningFill } from '@remixicon/react';
import { useSignup } from './components/use-signup';
import { AvatarCropDialog } from './components/avatar-crop-dialog';
import { AvatarUpload } from './components/avatar-upload';
import { SignupFormFields } from './components/signup-form-fields';

function SignupContent() {
  const {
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
  } = useSignup();

  return (
    <>
      <canvas ref={canvasRef} className="hidden" />

      {/* Crop Dialog */}
      {cropOpen && srcDataUrl && (
        <AvatarCropDialog
          t={t}
          srcDataUrl={srcDataUrl}
          imgRef={imgRef}
          cropBox={cropBox}
          onImgLoad={onImgLoad}
          onMouseDown={onMouseDown}
          onConfirm={handleCropConfirm}
          onCancel={handleCropCancel}
        />
      )}

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="block w-full space-y-5">
          <div className="space-y-1.5 pb-3">
            <h1 className="text-2xl font-semibold tracking-tight text-center">
              {t('auth.signup.title')}
            </h1>
            <p className="text-sm text-muted-foreground text-center">
              {t('auth.signup.subtitle')}
            </p>
          </div>

          <Alert size="sm" close={false}>
            <AlertIcon>
              <RiErrorWarningFill className="text-primary" />
            </AlertIcon>
            <AlertTitle className="text-accent-foreground">
              {t('auth.signup.smsWarning')}
            </AlertTitle>
          </Alert>

          {error && (
            <Alert variant="destructive">
              <AlertIcon>
                <AlertCircle />
              </AlertIcon>
              <AlertTitle>{error}</AlertTitle>
            </Alert>
          )}

          <AvatarUpload
            t={t}
            fileInputRef={fileInputRef}
            avatarPreview={avatarPreview}
            onFileChange={handleFileChange}
            onRemove={handleRemoveAvatar}
          />

          <SignupFormFields
            t={t}
            control={form.control}
            passwordVisible={passwordVisible}
            onTogglePasswordVisible={() => setPasswordVisible(!passwordVisible)}
            passwordConfirmationVisible={passwordConfirmationVisible}
            onTogglePasswordConfirmationVisible={() =>
              setPasswordConfirmationVisible(!passwordConfirmationVisible)
            }
          />

          <Button type="submit" disabled={isProcessing} className="w-full">
            {isProcessing && <LoaderCircleIcon className="size-4 animate-spin me-2" />}
            {t('auth.signup.submitButton')}
          </Button>

          <div className="text-sm text-muted-foreground text-center">
            {t('auth.signup.alreadyRegistered')}{' '}
            <Link
              href="/signin"
              className="text-sm font-semibold text-foreground hover:text-primary"
            >
              {t('auth.signup.signinLink')}
            </Link>
          </div>
        </form>
      </Form>
    </>
  );
}

export default function Page() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center min-h-screen">
          <LoaderCircleIcon className="size-8 animate-spin text-primary" />
        </div>
      }
    >
      <SignupContent />
    </Suspense>
  );
}
