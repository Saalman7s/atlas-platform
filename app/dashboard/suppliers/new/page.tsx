import { SupplierForm } from '../_components/supplier-form'

export default function NewSupplierPage() {
  return (
    <div className="container-fluid py-6 px-6 max-w-3xl">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-foreground">افزودن فروشگاه جدید</h1>
        <p className="text-muted-foreground text-sm mt-1">اطلاعات فروشگاه طرف قرارداد را وارد کنید</p>
      </div>
      <SupplierForm />
    </div>
  )
}
