import { Component } from '@angular/core';
import { NgFor } from '@angular/common';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';

@Component({
  selector: 'app-plan-prompt',
  standalone: true,
  imports: [NgFor, ReactiveFormsModule],
  templateUrl: './plan-prompt.component.html',
  styleUrls: ['./plan-prompt.component.scss'],
})
export class PlanPromptComponent {
  readonly goal = new FormControl('', { nonNullable: true });
  readonly examples = [
    'Build muscle with dumbbells, three days a week',
    'Get stronger, but I have a bad knee',
    'Lose fat at home in 20 minutes',
  ];

  constructor(private router: Router) {}

  start(goal: string): void {
    this.router.navigate(['/plan'], { queryParams: goal.trim() ? { goal: goal.trim() } : {} });
  }
}
