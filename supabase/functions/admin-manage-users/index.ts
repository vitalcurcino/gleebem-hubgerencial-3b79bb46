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
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY')!
    
    // First verify the caller is an admin
    const authHeader = req.headers.get('Authorization')
    if (!authHeader) {
      console.error('No authorization header provided')
      return new Response(
        JSON.stringify({ error: 'Unauthorized: No authorization header' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const token = authHeader.replace('Bearer ', '')
    const supabaseClient = createClient(supabaseUrl, supabaseAnonKey)
    
    const { data: { user }, error: userError } = await supabaseClient.auth.getUser(token)
    
    if (userError || !user) {
      console.error('Invalid token or user not found:', userError)
      return new Response(
        JSON.stringify({ error: 'Unauthorized: Invalid token' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Cliente com service role para todas as operações (incluindo verificação de admin)
    const supabase = createClient(supabaseUrl, supabaseServiceKey)

    // Check if user has admin role usando service role para ignorar RLS
    const { data: userRoles, error: rolesError } = await supabase
      .from('user_roles')
      .select('role')
      .eq('user_id', user.id)

    const isAdmin = userRoles?.some(r => r.role === 'admin')
    const isColaborador = userRoles?.some(r => r.role === 'colaborador')
    if (rolesError || (!isAdmin && !isColaborador)) {
      console.error('User is not an admin or colaborador:', user.id, rolesError)
      return new Response(
        JSON.stringify({ error: 'Forbidden: Admin or colaborador access required' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    console.log('Admin user verified:', user.id)

    const { action, email, password, role, roles, userId, name, companyId } = await req.json()
    // Support both `role` (string) and `roles` (array), defaulting to 'user'
    const resolvedRole = role || (roles && roles[0]) || 'user'

    console.log('Action received:', action)

    switch (action) {
      case 'create':
      case 'create-user': {
        console.log('Creating user with email:', email)
        
        const { data: newUser, error: createError } = await supabase.auth.admin.createUser({
          email,
          password,
          email_confirm: true,
        })

        let userId: string

        if (createError) {
          // If email already exists, look up the existing user
          if (createError.code === 'email_exists') {
            console.log('Email already exists, looking up existing user...')
            const { data: { users }, error: listError } = await supabase.auth.admin.listUsers()
            const existingUser = users?.find(u => u.email === email)
            if (listError || !existingUser) {
              return new Response(
                JSON.stringify({ error: 'Este email já está cadastrado no sistema.' }),
                { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
              )
            }
            userId = existingUser.id
            console.log('Found existing user:', userId)
          } else {
            console.error('Error creating user:', createError)
            return new Response(
              JSON.stringify({ error: createError.message }),
              { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
            )
          }
        } else {
          userId = newUser.user.id
        }

        console.log('User resolved, updating profile...')

        // Atualizar perfil com nome e empresa
        const { error: profileError } = await supabase
          .from('profiles')
          .update({
            name: name,
            company_id: companyId 
          })
          .eq('id', userId)

        if (profileError) {
          console.error('Error updating profile:', profileError)
        }

        console.log('Profile updated, assigning role...')

        // Atribuir role ao usuário
        const { error: roleError } = await supabase.rpc('assign_role_admin', {
          _target: userId,
          _role: resolvedRole,
          _by: userId,
        })

        if (roleError) {
          console.error('Error assigning role:', roleError)
          return new Response(
            JSON.stringify({ error: 'User created but failed to assign role: ' + roleError.message }),
            { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          )
        }

        console.log('User resolved successfully:', userId)
        return new Response(
          JSON.stringify({ user: { id: userId } }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }


      case 'assign-role': {
        const { error: roleError } = await supabase.rpc('assign_role_admin', {
          _target: userId,
          _role: role,
          _by: userId,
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
        const { error: profileError } = await supabase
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
          const { error: emailError } = await supabase.auth.admin.updateUserById(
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
          const { error: passwordError } = await supabase.auth.admin.updateUserById(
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
          await supabase
            .from('user_roles')
            .delete()
            .eq('user_id', userId)

          // Adicionar nova role
          const { error: roleError } = await supabase.rpc('assign_role_admin', {
            _target: userId,
            _role: role,
            _by: userId,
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
        const { data: profiles, error: profilesError } = await supabase
          .from('profiles')
          .select('id, email, created_at, name, company_id')

        if (profilesError) {
          console.error('Error fetching profiles:', profilesError)
          return new Response(
            JSON.stringify({ error: profilesError.message }),
            { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          )
        }

        const { data: roles, error: rolesError } = await supabase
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

      case 'delete-user': {
        console.log('Deleting user:', userId)

        // Prevent deleting the current admin user
        if (userId === user.id) {
          return new Response(
            JSON.stringify({ error: 'Você não pode excluir seu próprio usuário' }),
            { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          )
        }

        // Delete user from auth (this will cascade to profiles and user_roles due to ON DELETE CASCADE)
        const { error: deleteError } = await supabase.auth.admin.deleteUser(userId)

        if (deleteError) {
          console.error('Error deleting user:', deleteError)
          return new Response(
            JSON.stringify({ error: deleteError.message }),
            { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          )
        }

        console.log('User deleted successfully')
        return new Response(
          JSON.stringify({ success: true }),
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
      JSON.stringify({ error: (error as Error).message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})
