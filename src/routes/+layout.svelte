<script>
    import NavBar from '$lib/components/NavBar.svelte';
    import { page } from '$app/stores';
    
    // You can customize the title based on the current route
    $: title = getPageTitle($page.url.pathname);
    
    function getPageTitle(pathname) {
        // Customize titles based on routes
        switch (pathname) {
            case '/':
                return 'Home';
            case '/about':
                return 'About';
            case '/contact':
                return 'Contact';
            default:
                // Extract title from pathname (e.g., /users/profile -> Profile)
                const segments = pathname.split('/').filter(Boolean);
                return segments.length > 0 
                    ? segments[segments.length - 1].charAt(0).toUpperCase() + segments[segments.length - 1].slice(1)
                    : 'ReconX';
        }
    }
</script>

<NavBar {title} />

<main>
    <slot />
</main>

<style>
    main {
        padding: 1rem;
        margin-top: 60px; /* Adjust based on your navbar height */
    }
</style>