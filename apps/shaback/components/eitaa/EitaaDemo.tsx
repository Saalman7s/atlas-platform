'use client';

import { useState } from 'react';
import { useEitaa } from '@/providers/eitaa-provider';
import { useEitaaBackButton } from '@/hooks/useEitaaBackButton';
import { useEitaaTheme } from '@/hooks/useEitaaTheme';
import { useEitaaHaptic } from '@/hooks/useEitaaHaptic';
import { useEitaaViewport } from '@/hooks/useEitaaViewport';
import { useEitaaClosingConfirmation } from '@/hooks/useEitaaClosingConfirmation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

/**
 * Demo component showing Eitaa SDK integration
 * This is for demonstration purposes only
 */
export function EitaaDemo() {
  const { isEitaaEnvironment, webApp } = useEitaa();
  const { colorScheme, isDark, themeParams } = useEitaaTheme();
  const { impactOccurred, notificationOccurred } = useEitaaHaptic();
  const { height, safeAreaInset, isExpanded } = useEitaaViewport();
  const [hasChanges, setHasChanges] = useState(false);
  
  useEitaaBackButton({
    
    onBack: () => {
      impactOccurred('light');
      alert('Back button clicked!');
    },
  });
  
  useEitaaClosingConfirmation(hasChanges);

  if (!isEitaaEnvironment) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Eitaa SDK Demo</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">
            این component فقط در محیط ایتا قابل مشاهده است.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Eitaa SDK Demo</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <h3 className="font-semibold mb-2">Environment Info</h3>
          <div className="text-sm space-y-1">
            <p>Platform: {webApp?.platform || 'unknown'}</p>
            <p>Version: {webApp?.version || 'unknown'}</p>
            <p>Color Scheme: {colorScheme}</p>
            <p>Is Dark: {isDark ? 'Yes' : 'No'}</p>
            <p>Is Expanded: {isExpanded ? 'Yes' : 'No'}</p>
          </div>
        </div>

        <div>
          <h3 className="font-semibold mb-2">Viewport Info</h3>
          <div className="text-sm space-y-1">
            <p>Height: {height}px</p>
            <p>Safe Area Top: {safeAreaInset.top}px</p>
            <p>Safe Area Bottom: {safeAreaInset.bottom}px</p>
          </div>
        </div>

        <div>
          <h3 className="font-semibold mb-2">Theme Colors</h3>
          <div className="text-sm space-y-1">
            <p>BG Color: {themeParams.bgColor || 'N/A'}</p>
            <p>Text Color: {themeParams.textColor || 'N/A'}</p>
            <p>Button Color: {themeParams.buttonColor || 'N/A'}</p>
          </div>
        </div>

        <div>
          <h3 className="font-semibold mb-2">Haptic Feedback</h3>
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={() => impactOccurred('light')}
            >
              Light Impact
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => impactOccurred('medium')}
            >
              Medium Impact
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => impactOccurred('heavy')}
            >
              Heavy Impact
            </Button>
          </div>
          <div className="flex flex-wrap gap-2 mt-2">
            <Button
              size="sm"
              variant="outline"
              onClick={() => notificationOccurred('success')}
            >
              Success
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => notificationOccurred('error')}
            >
              Error
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => notificationOccurred('warning')}
            >
              Warning
            </Button>
          </div>
        </div>

        <div>
          <h3 className="font-semibold mb-2">Closing Confirmation</h3>
          <Button
            size="sm"
            variant={hasChanges ? 'primary' : 'outline'}
            onClick={() => setHasChanges(!hasChanges)}
          >
            {hasChanges ? 'Disable' : 'Enable'} Closing Confirmation
          </Button>
          <p className="text-xs text-muted-foreground mt-2">
            {hasChanges
              ? 'سعی کنید برنامک را ببندید - تاییدیه نمایش داده می‌شود'
              : 'برنامک بدون تاییدیه بسته می‌شود'}
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
