import { LoaderCircle } from 'lucide-react'
import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { useAuth } from './AuthProvider'
import { AppLayout } from '@/components/layout/AppLayout'

const AdminPage = lazy(() => import('@/pages/AdminPage').then((m) => ({ default: m.AdminPage })))
const BagJourneyPage = lazy(() =>
  import('@/pages/BagJourneyPage').then((m) => ({ default: m.BagJourneyPage })),
)
const BrewModePage = lazy(() => import('@/pages/BrewModePage').then((m) => ({ default: m.BrewModePage })))
const BrewLivePage = lazy(() => import('@/pages/BrewLivePage').then((m) => ({ default: m.BrewLivePage })))
const BrewPrintPage = lazy(() => import('@/pages/BrewPrintPage').then((m) => ({ default: m.BrewPrintPage })))
const RecipeBrewPreflightPage = lazy(() => import('@/pages/RecipeBrewPreflightPage').then((m) => ({ default: m.RecipeBrewPreflightPage })))
const CoffeePage = lazy(() => import('@/pages/CoffeePage').then((m) => ({ default: m.CoffeePage })))
const CommunityPage = lazy(() => import('@/pages/CommunityPage').then((m) => ({ default: m.CommunityPage })))
const DocsPage = lazy(() => import('@/pages/DocsPage').then((m) => ({ default: m.DocsPage })))
const EditProfilePage = lazy(() =>
  import('@/pages/EditProfilePage').then((m) => ({ default: m.EditProfilePage })),
)
const EditPreferencesPage = lazy(() =>
  import('@/pages/EditPreferencesPage').then((m) => ({ default: m.EditPreferencesPage })),
)
const EditCoffeePage = lazy(() =>
  import('@/pages/EditCoffeePage').then((m) => ({ default: m.EditCoffeePage })),
)
const ExplorePage = lazy(() => import('@/pages/ExplorePage').then((m) => ({ default: m.ExplorePage })))
const ExperimentsPage = lazy(() =>
  import('@/pages/ExperimentsPage').then((m) => ({ default: m.ExperimentsPage })),
)
const HomePage = lazy(() => import('@/pages/HomePage').then((m) => ({ default: m.HomePage })))
const LandingPage = lazy(() => import('@/pages/LandingPage').then((m) => ({ default: m.LandingPage })))
const LoginPage = lazy(() => import('@/pages/LoginPage').then((m) => ({ default: m.LoginPage })))
const MethodologyPage = lazy(() =>
  import('@/pages/MethodologyPage').then((m) => ({ default: m.MethodologyPage })),
)
const MyCoffeesPage = lazy(() => import('@/pages/MyCoffeesPage').then((m) => ({ default: m.MyCoffeesPage })))
const OnboardingPage = lazy(() =>
  import('@/pages/OnboardingPage').then((m) => ({ default: m.OnboardingPage })),
)
const ProfilePage = lazy(() => import('@/pages/ProfilePage').then((m) => ({ default: m.ProfilePage })))
const RegisterPage = lazy(() => import('@/pages/RegisterPage').then((m) => ({ default: m.RegisterPage })))
const ResultPage = lazy(() => import('@/pages/ResultPage').then((m) => ({ default: m.ResultPage })))
const RoasterPage = lazy(() => import('@/pages/RoasterPage').then((m) => ({ default: m.RoasterPage })))
const SavedPage = lazy(() => import('@/pages/SavedPage').then((m) => ({ default: m.SavedPage })))
const SettingsPage = lazy(() => import('@/pages/SettingsPage').then((m) => ({ default: m.SettingsPage })))
const PrepareCupPage = lazy(() => import('@/pages/PrepareCupPage').then((m) => ({ default: m.PrepareCupPage })))
const RecipesExplorePage = lazy(() => import('@/pages/RecipesExplorePage').then((m) => ({ default: m.RecipesExplorePage })))
const RecipeBuilderPage = lazy(() => import('@/pages/RecipeBuilderPage').then((m) => ({ default: m.RecipeBuilderPage })))
const RecipeDetailPage = lazy(() => import('@/pages/RecipeDetailPage').then((m) => ({ default: m.RecipeDetailPage })))
const RecipeHistoryPage = lazy(() => import('@/pages/RecipeHistoryPage').then((m) => ({ default: m.RecipeHistoryPage })))
const RecipeVersionPage = lazy(() => import('@/pages/RecipeVersionPage').then((m) => ({ default: m.RecipeVersionPage })))
const RecipeVariantsPage = lazy(() => import('@/pages/RecipeVariantsPage').then((m) => ({ default: m.RecipeVariantsPage })))
const RecipeAnalyticsPage = lazy(() => import('@/pages/RecipeAnalyticsPage').then((m) => ({ default: m.RecipeAnalyticsPage })))
const RecipeAdaptPage = lazy(() => import('@/pages/RecipeAdaptPage').then((m) => ({ default: m.RecipeAdaptPage })))
const SystemRecipesLibraryPage = lazy(() => import('@/pages/SystemRecipesLibraryPage').then((m) => ({ default: m.SystemRecipesLibraryPage })))
const SystemRecipeAdaptPage = lazy(() => import('@/pages/SystemRecipeAdaptPage').then((m) => ({ default: m.SystemRecipeAdaptPage })))
const MyRecipesPage = lazy(() => import('@/pages/MyRecipesPage').then((m) => ({ default: m.MyRecipesPage })))
const EquipmentPage = lazy(() => import('@/pages/EquipmentPage').then((m) => ({ default: m.EquipmentPage })))
const BrewSetupsPage = lazy(() => import('@/pages/BrewSetupsPage').then((m) => ({ default: m.BrewSetupsPage })))
const SavedRecipesPage = lazy(() => import('@/pages/SavedRecipesPage').then((m) => ({ default: m.SavedRecipesPage })))
const InvitationPage = lazy(() => import('@/pages/InvitationPage').then((m) => ({ default: m.InvitationPage })))
const CollaborationPage = lazy(() => import('@/pages/CollaborationPage').then((m) => ({ default: m.CollaborationPage })))
const ComparisonPage = lazy(() => import('@/pages/ComparisonPage').then((m) => ({ default: m.ComparisonPage })))


function Protected({
  children,
  allowIncomplete = false,
}: {
  children: React.ReactNode
  allowIncomplete?: boolean
}) {
  const { user, profile, loading } = useAuth(),
    location = useLocation()
  if (loading)
    return (
      <div className="grid min-h-[60dvh] place-items-center">
        <LoaderCircle className="animate-spin text-caramel" />
      </div>
    )
  if (!user) return <Navigate to="/login" state={{ from: location }} replace />
  if (!allowIncomplete && (!profile || !profile.onboardingCompleted))
    return <Navigate to="/onboarding" replace />
  return children
}

export function AppRouter() {
  return (
    <Suspense
      fallback={
        <div className="grid min-h-[60dvh] place-items-center">
          <LoaderCircle className="animate-spin text-caramel" />
        </div>
      }
    >
      <Routes>
        <Route element={<AppLayout />}>
          <Route path="/" element={<LandingPage />} />
          <Route path="/explorar" element={<ExplorePage />} />
          <Route path="/cafes/:coffeeId" element={<CoffeePage />} />
          <Route path="/tostadores/:roasterId" element={<RoasterPage />} />
          <Route path="/usuarios/:username" element={<ProfilePage />} />
          <Route path="/users/:username" element={<ProfilePage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/comunidad" element={<CommunityPage />} />
          <Route path="/community" element={<CommunityPage />} />
          <Route path="/invite/:token" element={<InvitationPage />} />
          <Route path="/recetas" element={<RecipesExplorePage />} />
          <Route path="/recetas/explorar" element={<RecipesExplorePage />} />
          <Route path="/recetas/sistema" element={<SystemRecipesLibraryPage />} />
          <Route path="/docs" element={<DocsPage />} />
          <Route path="/metodologia" element={<MethodologyPage />} />
          <Route
            path="/onboarding"
            element={
              <Protected allowIncomplete>
                <OnboardingPage />
              </Protected>
            }
          />
          <Route
            path="/preparar"
            element={<Protected><PrepareCupPage /></Protected>}
          />
          <Route
            path="/recetas/nueva"
            element={<Protected><RecipeBuilderPage /></Protected>}
          />
          <Route path="/recetas/:recipeId" element={<RecipeDetailPage />} />
          <Route path="/recetas/:recipeId/versiones/:versionId" element={<RecipeVersionPage />} />
          <Route path="/recipes/:recipeId" element={<RecipeDetailPage />} />
          <Route path="/recipes/:recipeId/versions/:versionId" element={<RecipeVersionPage />} />
          <Route path="/recetas/:recipeId/historial" element={<RecipeHistoryPage />} />
          <Route path="/recetas/:recipeId/variantes" element={<RecipeVariantsPage />} />
          <Route path="/recetas/:recipeId/analitica" element={<RecipeAnalyticsPage />} />
          <Route path="/recetas/:recipeId/preparar" element={<Protected><RecipeAdaptPage /></Protected>} />
          <Route path="/recetas/:recipeId/adaptar" element={<Protected><RecipeAdaptPage /></Protected>} />
          <Route path="/recetas/sistema/:recipeId/adaptar" element={<Protected><SystemRecipeAdaptPage /></Protected>} />
          <Route path="/sesiones/nueva" element={<Protected><CollaborationPage /></Protected>} />
          <Route path="/sesiones/:sessionId" element={<Protected><CollaborationPage /></Protected>} />
          <Route path="/sessions/new" element={<Protected><CollaborationPage /></Protected>} />
          <Route path="/sessions/:sessionId" element={<Protected><CollaborationPage /></Protected>} />
          <Route path="/comparar/:comparisonId" element={<Protected><ComparisonPage /></Protected>} />
          <Route path="/compare/:comparisonId" element={<Protected><ComparisonPage /></Protected>} />
          <Route path="/notificaciones" element={<Protected><Navigate to="/comunidad?tab=notifications" replace /></Protected>} />
          <Route path="/notifications" element={<Protected><Navigate to="/comunidad?tab=notifications" replace /></Protected>} />
          <Route path="/mi-cafelog/recetas" element={<Protected><MyRecipesPage /></Protected>} />
          <Route path="/mi-cafelog/equipo" element={<Protected><EquipmentPage /></Protected>} />
          <Route path="/mi-cafelog/configuraciones" element={<Protected><BrewSetupsPage /></Protected>} />
          <Route path="/mi-cafelog/inventario" element={<Protected><MyCoffeesPage /></Protected>} />
          <Route path="/mi-cafelog/guardadas" element={<Protected><SavedRecipesPage /></Protected>} />
          <Route
            path="/inicio"
            element={
              <Protected>
                <HomePage />
              </Protected>
            }
          />
          <Route
            path="/mis-cafes"
            element={
              <Protected>
                <MyCoffeesPage />
              </Protected>
            }
          />
          <Route
            path="/cafes/:coffeeId/editar"
            element={
              <Protected>
                <EditCoffeePage />
              </Protected>
            }
          />
          <Route
            path="/registrar"
            element={
              <Protected>
                <RegisterPage />
              </Protected>
            }
          />
          <Route
            path="/resultados/:logId"
            element={<ResultPage />}
          />
          <Route
            path="/brews/:logId"
            element={<ResultPage />}
          />
          <Route
            path="/bolsas/:bagId"
            element={
              <Protected>
                <BagJourneyPage />
              </Protected>
            }
          />
          <Route
            path="/preparar/:logId"
            element={
              <Protected>
                <BrewModePage />
              </Protected>
            }
          />
          <Route
            path="/preparar/receta/:recipeVersionId"
            element={
              <Protected>
                <RecipeBrewPreflightPage />
              </Protected>
            }
          />
          <Route
            path="/live/:sessionId"
            element={
              <Protected>
                <BrewLivePage />
              </Protected>
            }
          />
          <Route
            path="/brewprint/:sessionId"
            element={
              <Protected>
                <BrewPrintPage />
              </Protected>
            }
          />
          <Route
            path="/experimentos"
            element={
              <Protected>
                <ExperimentsPage />
              </Protected>
            }
          />
          <Route
            path="/guardados"
            element={
              <Protected>
                <SavedPage />
              </Protected>
            }
          />
          <Route
            path="/mi-perfil"
            element={
              <Protected>
                <ProfilePage own />
              </Protected>
            }
          />
          <Route
            path="/mi-perfil/editar"
            element={
              <Protected>
                <EditProfilePage />
              </Protected>
            }
          />
          <Route
            path="/mi-perfil/preferencias"
            element={
              <Protected>
                <EditPreferencesPage />
              </Protected>
            }
          />
          <Route
            path="/ajustes"
            element={
              <Protected>
                <SettingsPage />
              </Protected>
            }
          />
          <Route
            path="/admin"
            element={
              <Protected>
                <AdminPage />
              </Protected>
            }
          />
          <Route
            path="/admin/cafes"
            element={
              <Protected>
                <AdminPage section="coffees" />
              </Protected>
            }
          />
          <Route
            path="/admin/reportes"
            element={
              <Protected>
                <AdminPage section="reports" />
              </Protected>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </Suspense>
  )
}
