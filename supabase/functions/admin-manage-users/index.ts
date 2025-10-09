import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-admin-key',
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    const authHeader = req.headers.get('Authorization')
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: 'Missing authorization header' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY')!
    
    // Cliente com service role para operações admin
    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey)
    
    // Cliente com token do usuário para verificação
    const token = authHeader.replace('Bearer ', '')
    const supabaseUser = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } }
    })

    const { data: { user }, error: userError } = await supabaseUser.auth.getUser(token)

    if (userError || !user) {
      return new Response(
        JSON.stringify({ error: 'Invalid or expired token' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Verificar se o usuário é admin usando o cliente admin
    const { data: roles } = await supabaseAdmin
      .from('user_roles')
      .select('role')
      .eq('user_id', user.id)

    const isAdmin = roles?.some(r => r.role === 'admin')
    if (!isAdmin) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized: Admin access required' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const { action, email, password, role, userId, name, companyId } = await req.json()

    console.log('Action received:', action)

    switch (action) {
      case 'create': {
        console.log('Creating user with email:', email)
        
        const { data: newUser, error: createError } = await supabaseAdmin.auth.admin.createUser({
          email,
          password,
          email_confirm: true,
        })

        if (createError) {
          console.error('Error creating user:', createError)
          return new Response(
            JSON.stringify({ error: createError.message }),
            { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          )
        }

        console.log('User created, updating profile...')

        // Atualizar perfil com nome e empresa
        const { error: profileError } = await supabaseAdmin
          .from('profiles')
          .update({
            name: name,
            company_id: companyId 
          })
          .eq('id', newUser.user.id)

        if (profileError) {
          console.error('Error updating profile:', profileError)
        }

        console.log('Profile updated, assigning role...')

        // Atribuir role ao usuário
        const { error: roleError } = await supabaseAdmin.rpc('assign_role_admin', {
          _target: newUser.user.id,
          _role: role || 'user',
          _by: newUser.user.id,
        })

        if (roleError) {
          console.error('Error assigning role:', roleError)
          return new Response(
            JSON.stringify({ error: 'User created but failed to assign role: ' + roleError.message }),
            { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          )
        }

        console.log('User created successfully:', newUser.user.id)
        return new Response(
          JSON.stringify({ user: newUser.user }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      case 'assign-role': {
        const { error: roleError } = await supabaseAdmin.rpc('assign_role_admin', {
          _target: userId,
          _role: role,
          _by: user.id,
        })

        if (roleError) {
          console.error('Error assigning role:', roleError)
          return new Response(
            JSON.stringify({ error: roleError.message }),
            { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          )
        }

        console.log('Role assigned successfully')
        return new Response(
          JSON.stringify({ success: true }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      case 'update-user': {
        console.log('Updating user:', userId)

        // Atualizar perfil
        const { error: profileError } = await supabaseAdmin
          .from('profiles')
          .update({
            name: name,
            company_id: companyId 
          })
          .eq('id', userId)

        if (profileError) {
          console.error('Error updating profile:', profileError)
          return new Response(
            JSON.stringify({ error: profileError.message }),
            { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          )
        }

        // Atualizar email se fornecido
        if (email) {
          const { error: emailError } = await supabaseAdmin.auth.admin.updateUserById(
            userId,
            { email }
          )

          if (emailError) {
            console.error('Error updating email:', emailError)
            return new Response(
              JSON.stringify({ error: emailError.message }),
              { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
            )
          }
        }

        // Atualizar senha se fornecida
        if (password) {
          const { error: passwordError } = await supabaseAdmin.auth.admin.updateUserById(
            userId,
            { password }
          )

          if (passwordError) {
            console.error('Error updating password:', passwordError)
            return new Response(
              JSON.stringify({ error: passwordError.message }),
              { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
            )
          }
        }

        // Atualizar role se fornecida
        if (role) {
          // Remover role antiga
          await supabaseAdmin
            .from('user_roles')
            .delete()
            .eq('user_id', userId)

          // Adicionar nova role
          const { error: roleError } = await supabaseAdmin.rpc('assign_role_admin', {
            _target: userId,
            _role: role,
            _by: user.id,
          })

          if (roleError) {
            console.error('Error updating role:', roleError)
          }
        }

        console.log('User updated successfully')
        return new Response(
          JSON.stringify({ success: true }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      case 'list-users': {
        const { data: profiles, error: profilesError } = await supabaseAdmin
          .from('profiles')
          .select('id, email, created_at, name, company_id')

        if (profilesError) {
          console.error('Error fetching profiles:', profilesError)
          return new Response(
            JSON.stringify({ error: profilesError.message }),
            { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          )
        }

        const { data: roles, error: rolesError } = await supabaseAdmin
          .from('user_roles')
          .select('user_id, role')

        if (rolesError) {
          console.error('Error fetching roles:', rolesError)
        }

        const usersWithRoles = profiles.map(profile => ({
          ...profile,
          roles: roles?.filter(r => r.user_id === profile.id).map(r => r.role) || [],
        }))

        return new Response(
          JSON.stringify({ users: usersWithRoles }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      default:
        return new Response(
          JSON.stringify({ error: 'Invalid action' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
    }
  } catch (error) {
    console.error('Error in admin-manage-users:', error)
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})
