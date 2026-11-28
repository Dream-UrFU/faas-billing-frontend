import { createBrowserRouter } from 'react-router'
import { DashboardPage } from '../pages/dashboard/DashboardPage'
import { OnboardingPage } from '../pages/onboarding/OnboardingPage'
import {
  FunctionDetailPage,
  FunctionsPage,
  InvoicesPage,
  JournalPage,
  NotFoundPage,
  PlansPage,
} from '../pages/placeholders'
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
      { path: 'invoices', element: <InvoicesPage /> },
      { path: 'journal', element: <JournalPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]

export const router = createBrowserRouter(routes)
