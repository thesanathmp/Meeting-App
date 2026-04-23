import { registerTenant } from '../src/services/auth.service.js';
import { createTenantUser, getTenantUsers } from '../src/services/user.service.js';

async function test() {
  try {
    console.log('--- Testing Tenant Registration ---');
    const regResult = await registerTenant({
      companyName: 'Acme Corp',
      domainName: 'acme.com',
      adminName: 'John Doe',
      password: 'Password123'
    });
    console.log('✅ Tenant Registered:', regResult.tenant.slug);
    console.log('✅ Admin Email:', regResult.user.email);

    console.log('\n--- Testing Member Creation ---');
    const member = await createTenantUser(regResult.tenant.id, {
      name: 'Alice Smith',
      emailUsername: 'alice',
      password: 'AlicePassword123'
    });
    console.log('✅ Member Created:', member.email);

    console.log('\n--- Testing Member Listing ---');
    const users = await getTenantUsers(regResult.tenant.id);
    console.log('✅ Users Count:', users.length);
    console.log('✅ Users:', users.map((u: any) => u.email).join(', '));

    process.exit(0);
  } catch (e: any) {
    console.error('❌ Test failed:', e.message);
    process.exit(1);
  }
}
test();
