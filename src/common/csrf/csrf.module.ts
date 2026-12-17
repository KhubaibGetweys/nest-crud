import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { CsrfController } from './csrf.controller.js';
import { CsrfGuard } from './csrf.guard.js';
import { CsrfService } from './csrf.service.js';

@Module({
  controllers: [CsrfController],
  providers: [
    CsrfService,
    // APP_GUARD = global guard for every route in the app (runs before controller guards)
    { provide: APP_GUARD, useClass: CsrfGuard },
  ],
  exports: [CsrfService],
})
export class CsrfModule {}
