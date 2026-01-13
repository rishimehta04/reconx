<script>
    import { goto } from '$app/navigation';
    import { Plus } from 'lucide-svelte';
    import "./barstyles.css";

    function navigateToCreateContact() {
        goto('/contact');
    }
</script>

<footer class="footer-bar">
    <button class="add-button" on:click={navigateToCreateContact} aria-label="Add contact">
        <Plus size={24} />
    </button>
</footer>
