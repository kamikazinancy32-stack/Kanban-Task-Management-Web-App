import { TestBed } from '@angular/core/testing';
import { lastValueFrom, take, toArray } from 'rxjs';
import { SettingsService } from './settings.service';

describe('SettingsService', () => {
  it('shares preference changes through a read-only observable', async () => {
    const service = TestBed.inject(SettingsService);
    const values = lastValueFrom(service.defaultPriority$.pipe(take(2), toArray()));

    service.setDefaultPriority('high');

    await expect(values).resolves.toEqual(['all', 'high']);
  });
});
