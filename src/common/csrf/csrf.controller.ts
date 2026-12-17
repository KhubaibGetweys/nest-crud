import { Controller, Get, Res } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiProperty, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import { CSRF_COOKIE, CsrfService } from './csrf.service.js';

class CsrfTokenResponse {
  @ApiProperty() csrfToken: string;
  @ApiProperty({ example: 'X-CSRF-Token' }) headerName: string;
  @ApiProperty() expiresAt: Date;
}

@ApiTags('csrf')
@Controller('csrf')
export class CsrfController {
  constructor(private readonly csrf: CsrfService) { }

  @Get('token')
  @ApiOperation({
    summary: 'Get a CSRF token',
    description:
      'Send the returned token in the `X-CSRF-Token` header on POST/PUT/PATCH/DELETE ' +
      'requests that do NOT use `Authorization: Bearer`. Also set as a cookie for same-site clients.',
  })
  @ApiOkResponse({ type: CsrfTokenResponse })
  getToken(@Res({ passthrough: true }) res: Response): CsrfTokenResponse {
    const { token, expiresAt } = this.csrf.generate();

    res.cookie(CSRF_COOKIE, token, {
      httpOnly: true,
      sameSite: 'strict',
      secure: process.env.NODE_ENV === 'production',
      maxAge: this.csrf.maxAgeMs,
      path: '/',
    });
    res.setHeader('Cache-Control', 'no-store');

    return { csrfToken: token, headerName: 'X-CSRF-Token', expiresAt };
  }
}
