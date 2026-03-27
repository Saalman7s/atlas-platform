import { SupplierForm } from '../_components/supplier-form'
import { Container } from '@/components/common/container'

export default function NewSupplierPage() {
  return (
    <Container>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-foreground">افزودن فروشگاه جدید</h1>
        <p className="text-muted-foreground text-sm mt-1">اطلاعات فروشگاه طرف قرارداد را وارد کنید</p>
      </div>
      <SupplierForm />
    </Container>
  )
}
