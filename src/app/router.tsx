import { createBrowserRouter, type RouteObject } from 'react-router'
import { NotFoundPage } from '../pages/NotFoundPage'
import { AppLayout } from './layout/AppLayout'
import { PageLoader } from './PageLoader'
import { RouteError } from './RouteError'

/**
 * Экраны грузятся отдельными чанками: открыть дашборд не значит скачать
 * редактор тарифа и журнал. Роутер ждёт чанк до перехода, поэтому
 * старый экран остаётся на месте, пока новый не загрузился.
 */
const page =
  (load: () => Promise<{ default: React.ComponentType }>): RouteObject['lazy'] =>
  async () => ({ Component: (await load()).default })

export const routes: RouteObject[] = [
  {
    element: <AppLayout />,
    errorElement: <RouteError />,
    hydrateFallbackElement: <PageLoader />,
    children: [
      {
        index: true,
        lazy: page(() =>
          import('../pages/dashboard/DashboardPage').then((m) => ({ default: m.DashboardPage })),
        ),
      },
      {
        path: 'functions',
        lazy: page(() =>
          import('../pages/functions/FunctionsPage').then((m) => ({ default: m.FunctionsPage })),
        ),
      },
      {
        path: 'functions/new',
        lazy: page(() =>
          import('../pages/onboarding/OnboardingPage').then((m) => ({
            default: m.OnboardingPage,
          })),
        ),
      },
      {
        path: 'functions/:id',
        lazy: page(() =>
          import('../pages/functions/FunctionDetailPage').then((m) => ({
            default: m.FunctionDetailPage,
          })),
        ),
      },
      {
        path: 'plans',
        lazy: page(() =>
          import('../pages/plans/PlansPage').then((m) => ({ default: m.PlansPage })),
        ),
      },
      {
        path: 'plans/new',
        lazy: page(() =>
          import('../pages/plans/NewPlanPage').then((m) => ({ default: m.NewPlanPage })),
        ),
      },
      {
        path: 'plans/:id',
        lazy: page(() =>
          import('../pages/plans/PlanEditorPage').then((m) => ({ default: m.PlanEditorPage })),
        ),
      },
      {
        path: 'invoices/:period?',
        lazy: page(() =>
          import('../pages/invoices/InvoicePage').then((m) => ({ default: m.InvoicePage })),
        ),
      },
      {
        path: 'journal',
        lazy: page(() =>
          import('../pages/journal/JournalPage').then((m) => ({ default: m.JournalPage })),
        ),
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]

export const router = createBrowserRouter(routes)
