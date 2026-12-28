import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AddUserInAddChannelDialog } from './add-user-in-add-channel-dialog';

describe('AddUserInAddChannelDialog', () => {
  let component: AddUserInAddChannelDialog;
  let fixture: ComponentFixture<AddUserInAddChannelDialog>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AddUserInAddChannelDialog],
    }).compileComponents();

    fixture = TestBed.createComponent(AddUserInAddChannelDialog);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
