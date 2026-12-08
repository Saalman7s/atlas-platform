import { Container, Toolbar, ToolbarHeading, ToolbarTitle } from '@atlas/ui'
import GrowthDashboard from '../_components/growth-dashboard'

export default function GrowthOverviewPage() {
  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>مسیر رشد</ToolbarTitle>
            <p className="text-sm text-muted-foreground">
              رشد شخصی شما: سطح، XP، تقویم مطالعه، نمودار و تاریخچهٔ امتیاز.
            </p>
          </ToolbarHeading>
        </Toolbar>
      </Container>
      <Container className="flex flex-col gap-2">
        <GrowthDashboard />
      </Container>
    </>
  )
}