'use client';

import { Fragment, useState } from 'react';
import { usePlugins } from '@/hooks/useAPI';
import { Card, CardContent, CardHeader, CardTitle } from '@atlas/ui';
import { Button } from '@atlas/ui';
import { Input } from '@atlas/ui';
import { Search, Download } from 'lucide-react';
import { toast, Toaster } from 'sonner';
import { Container } from '@atlas/ui';
import { Toolbar, ToolbarHeading } from '@/layouts/main/components/toolbar';

export default function PluginsPage() {
  const [search, setSearch] = useState('');
  const { data: pluginsData, isLoading } = usePlugins(search || undefined);

  const plugins = pluginsData?.plugins || [];

  return (
    <Fragment>
      <Toaster />
      <Container>
        <Toolbar>
          <ToolbarHeading
            title="فروشگاه افزونه‌ها"
            description="افزونه‌های منتخب برای سایت وردپرس شما"
          />
        </Toolbar>
      </Container>

      <Container>
        <div className="space-y-6">
          <div className="relative">
            <Search className="absolute start-3 top-3 w-4 h-4 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="جستجو در افزونه‌ها..."
              className="ps-10"
            />
          </div>

          {isLoading ? (
            <p className="text-center text-muted-foreground">در حال بارگذاری...</p>
          ) : plugins.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center text-muted-foreground">
                نتیجه‌ای یافت نشد
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {plugins.map((plugin: any) => (
                <Card
                  key={plugin.id}
                  className="overflow-hidden hover:shadow-lg transition"
                >
                  {plugin.thumbnail && (
                    <img
                      src={plugin.thumbnail}
                      alt={plugin.name}
                      className="w-full h-40 object-cover"
                    />
                  )}
                  <CardHeader>
                    <CardTitle className="text-lg">{plugin.name}</CardTitle>
                    <p className="text-sm text-muted-foreground mt-1">
                      {plugin.version && `نسخه ${plugin.version}`}
                    </p>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <p className="text-sm text-muted-foreground line-clamp-2">
                      {plugin.description}
                    </p>

                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground">
                        {plugin.downloads} دانلود
                      </span>
                      <span className="text-xl font-bold">
                        {plugin.price
                          ? `${plugin.price.toLocaleString('fa-IR')} تومان`
                          : 'رایگان'}
                      </span>
                    </div>

                    <Button
                      onClick={() => toast.info('برای خریدن، لطفا منتظر بمانید')}
                      className="w-full gap-2"
                    >
                      <Download className="w-4 h-4" />
                      خریدن
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </Container>
    </Fragment>
  );
}
