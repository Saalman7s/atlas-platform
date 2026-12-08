'use client'

import { useParams } from 'next/navigation'
import Link from 'next/link'
import { useState } from 'react'
import { Card, CardContent, Button } from '@atlas/ui'
import { Users, Edit, Trash2, Plus, ChevronLeft } from 'lucide-react'

interface UnitTab {
  id: string
  title: string
  body: string
}

const defaultUnits: Record<string, { title: string; kind: string; about: string; members: string[]; tabs: UnitTab[] }> = {
  'u1': { title: 'متربیان دورهٔ چهارم', kind: 'متربیان', about: 'متربیان فعال در دورهٔ چهارم تربیتی', members: ['علی رضایی', 'حسین کریمی'], tabs: [] },
  'u2': { title: 'کارگروه فرهنگی', kind: 'کارگروه', about: 'برنامه‌ریزی فرهنگی و اردوها', members: ['فاطمه محمدی'], tabs: [] },
}

export default function ClubUnitPage() {
  const params = useParams<{ id: string; unitId: string }>()
  const unitData = defaultUnits[params.unitId || ''] || {
    title: `واحد ${params.unitId}`,
    kind: 'واحد',
    about: 'توضیحی برای این واحد ثبت نشده.',
    members: [],
    tabs: [],
  }

  const [title, setTitle] = useState(unitData.title)
  const [about, setAbout] = useState(unitData.about)
  const [kind, setKind] = useState(unitData.kind)
  const [members, setMembers] = useState<string[]>(unitData.members)
  const [tabs, setTabs] = useState<UnitTab[]>(unitData.tabs)
  const [activeTab, setActiveTab] = useState(0)
  const [newMember, setNewMember] = useState('')
  const [showAddMember, setShowAddMember] = useState(false)
  const [newTabTitle, setNewTabTitle] = useState('')
  const [newTabBody, setNewTabBody] = useState('')
  const [showAddTab, setShowAddTab] = useState(false)
  const [editing, setEditing] = useState(false)

  const labels = ['درباره', 'اعضا', ...tabs.map((t) => t.title)]

  const addMember = () => {
    if (!newMember.trim()) return
    setMembers((m) => [...m, newMember.trim()])
    setNewMember('')
    setShowAddMember(false)
  }

  const addTab = () => {
    if (!newTabTitle.trim()) return
    setTabs((t) => [...t, { id: `tab-${Date.now()}`, title: newTabTitle.trim(), body: newTabBody.trim() }])
    setNewTabTitle('')
    setNewTabBody('')
    setShowAddTab(false)
  }

  const removeMember = (name: string) => {
    setMembers((m) => m.filter((x) => x !== name))
  }

  const removeTab = (id: string) => {
    setTabs((t) => t.filter((x) => x.id !== id))
  }

  return (
    <div className="space-y-4 p-4 md:p-6" dir="rtl">
      <div className="flex items-center gap-3">
        <Link href={`/dashboard/roshdaneh/clubs/${params.id}`} className="text-muted-foreground">
          <ChevronLeft className="h-5 w-5" />
        </Link>
        <h1 className="text-xl font-black">{title}</h1>
      </div>

      {/* Unit Header */}
      <Card>
        <CardContent className="p-4">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Users className="h-7 w-7" />
            </div>
            <div className="flex-1">
              <h2 className="text-lg font-bold">{title}</h2>
              <p className="text-sm text-muted-foreground">
                {kind} • {members.length} عضو
              </p>
              <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{about}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Tabs */}
      <div className="flex gap-2 overflow-x-auto pb-2">
        {labels.map((l, i) => (
          <button
            key={i}
            onClick={() => setActiveTab(i)}
            className={`px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${
              activeTab === i
                ? 'bg-primary text-primary-foreground'
                : 'bg-muted text-muted-foreground hover:bg-muted/80'
            }`}
          >
            {l}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {activeTab === 0 && (
        <Card>
          <CardContent className="p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-bold">دربارهٔ این واحد</h2>
              <Button size="sm" variant="ghost" onClick={() => setEditing(!editing)}>
                <Edit className="h-4 w-4" />
              </Button>
            </div>
            {editing ? (
              <div className="space-y-2">
                <input
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="نام واحد"
                />
                <input
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
                  value={kind}
                  onChange={(e) => setKind(e.target.value)}
                  placeholder="نوع"
                />
                <textarea
                  className="w-full rounded-lg border border-border bg-background p-2 text-sm"
                  rows={3}
                  value={about}
                  onChange={(e) => setAbout(e.target.value)}
                  placeholder="توضیحات"
                />
                <Button size="sm" onClick={() => setEditing(false)}>
                  ذخیره
                </Button>
              </div>
            ) : (
              <>
                <p className="text-sm text-muted-foreground leading-7">
                  {about || 'توضیحی ثبت نشده.'}
                </p>
                <div className="space-y-1 mt-3">
                  <div className="flex gap-2 text-sm">
                    <span className="text-muted-foreground w-16">نوع:</span>
                    <span>{kind}</span>
                  </div>
                  <div className="flex gap-2 text-sm">
                    <span className="text-muted-foreground w-16">اعضا:</span>
                    <span>{members.length} نفر</span>
                  </div>
                  <div className="flex gap-2 text-sm">
                    <span className="text-muted-foreground w-16">تب‌ها:</span>
                    <span>{tabs.length + 2} تب</span>
                  </div>
                </div>
              </>
            )}
            <div className="pt-3 border-t border-border space-y-2">
              <h3 className="font-bold text-sm">مدیریت</h3>
              <Button size="sm" variant="secondary" className="w-full" onClick={() => setShowAddTab(!showAddTab)}>
                <Plus className="h-4 w-4 ml-1" /> افزودن تب جدید
              </Button>
              {showAddTab && (
                <div className="space-y-2">
                  <input
                    className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
                    placeholder="عنوان تب"
                    value={newTabTitle}
                    onChange={(e) => setNewTabTitle(e.target.value)}
                  />
                  <textarea
                    className="w-full rounded-lg border border-border bg-background p-2 text-sm"
                    rows={2}
                    placeholder="متن تب"
                    value={newTabBody}
                    onChange={(e) => setNewTabBody(e.target.value)}
                  />
                  <Button size="sm" onClick={addTab}>
                    افزودن
                  </Button>
                </div>
              )}
              <Button
                size="sm"
                variant="outline"
                className="w-full text-red-500"
                onClick={() => {
                  if (confirm('واحد حذف شود؟')) window.history.back()
                }}
              >
                <Trash2 className="h-4 w-4 ml-1" /> حذف واحد
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {activeTab === 1 && (
        <Card>
          <CardContent className="p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-bold">اعضای {title} ({members.length})</h2>
              <Button size="sm" variant="ghost" onClick={() => setShowAddMember(!showAddMember)}>
                <Plus className="h-4 w-4" />
              </Button>
            </div>
            {showAddMember && (
              <div className="flex gap-2">
                <input
                  className="flex-1 rounded-lg border border-border bg-background px-3 py-2 text-sm"
                  placeholder="نام عضو"
                  value={newMember}
                  onChange={(e) => setNewMember(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && addMember()}
                />
                <Button size="sm" onClick={addMember}>
                  افزودن
                </Button>
              </div>
            )}
            <div className="space-y-2">
              {members.map((m, i) => (
                <div key={i} className="flex items-center gap-3 py-2 border-b border-border/50 last:border-0">
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-500 text-sm font-bold">
                    {m.charAt(0)}
                  </div>
                  <span className="flex-1 text-sm font-medium">{m}</span>
                  <button className="text-muted-foreground hover:text-red-500" onClick={() => removeMember(m)}>
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
              {members.length === 0 && (
                <p className="text-sm text-muted-foreground">عضوی ثبت نشده.</p>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {activeTab >= 2 && tabs[activeTab - 2] && (
        <Card>
          <CardContent className="p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">{tabs[activeTab - 2].title}</h2>
              <button
                className="text-muted-foreground hover:text-red-500"
                onClick={() => removeTab(tabs[activeTab - 2].id)}
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
            <p className="text-sm text-muted-foreground leading-7">
              {tabs[activeTab - 2].body || 'متنی ثبت نشده.'}
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
