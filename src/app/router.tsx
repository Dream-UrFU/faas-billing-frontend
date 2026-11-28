import { createBrowserRouter } from 'react-router'
import { DashboardPage } from '../pages/dashboard/DashboardPage'
import { FunctionDetailPage } from '../pages/functions/FunctionDetailPage'
import { FunctionsPage } from '../pages/functions/FunctionsPage'
import { InvoicePage } from '../pages/invoices/InvoicePage'
import { JournalPage } from '../pages/journal/JournalPage'
import { OnboardingPage } from '../pages/onboarding/OnboardingPage'
import { NewPlanPage } from '../pages/plans/NewPlanPage'
import { PlanEditorPage } from '../pages/plans/PlanEditorPage'
import { NotFoundPage } from '../pages/NotFoundPage'
import { PlansPage } from '../pages/plans/PlansPage'
import { AppLayout } from './layout/AppLayout'
import { RouteError } from './RouteError'

export const routes = [
  {
    element: <AppLayout />,
    errorElement: <RouteError />,
    children: [
      { index: true, element: <DashboardPage /> },
      { path: 'functions', element: <FunctionsPage /> },
      { path: 'functions/new', element: <OnboardingPage /> },
      { path: 'functions/:id', element: <FunctionDetailPage /> },
      { path: 'plans', element: <PlansPage /> },
      { path: 'plans/new', element: <NewPlanPage /> },
      { path: 'plans/:id', element: <PlanEditorPage /> },
      { path: 'invoices', element: <InvoicePage /> },
      { path: 'invoices/:period', element: <InvoicePage /> },
      { path: 'journal', element: <JournalPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]

export const router = createBrowserRouter(routes)
