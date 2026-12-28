import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FlexTextComponent } from '../../../../shared/components/flex-text/flex-text.component';
import { IconComponent } from '../../../../shared/components/icon/icon.component';

@Component({
  selector: 'app-hero-banner',
  standalone: true,
  imports: [RouterLink, FlexTextComponent, IconComponent],
  templateUrl: './hero-banner.component.html',
  styleUrls: ['./hero-banner.component.scss'],
})
export class HeroBannerComponent {
  readonly headline = ['Touch', 'a muscle.', 'Train it.'];
}
