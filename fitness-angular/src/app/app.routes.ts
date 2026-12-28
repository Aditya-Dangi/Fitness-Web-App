import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    title: 'FitApp: exercises, form coach and training plans',
    loadComponent: () =>
      import('./features/home/home.component').then(m => m.HomeComponent),
  },
  {
    path: 'exercise/:id',
    title: 'Exercise | FitApp',
    loadComponent: () =>
      import('./features/exercise-detail/exercise-detail.component').then(
        m => m.ExerciseDetailComponent
      ),
  },
  {
    path: 'coach',
    title: 'Form coach | FitApp',
    loadComponent: () =>
      import('./features/coach/coach.component').then(m => m.CoachComponent),
  },
  {
    path: 'plan',
    title: 'Training plan | FitApp',
    loadComponent: () =>
      import('./features/plan/plan.component').then(m => m.PlanComponent),
  },
  {
    path: 'schedule',
    title: 'Monthly schedule | FitApp',
    loadComponent: () =>
      import('./features/schedule/schedule.component').then(m => m.ScheduleComponent),
  },
  { path: '**', redirectTo: '' },
];
