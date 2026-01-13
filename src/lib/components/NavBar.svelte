<script>
	import { goto } from '$app/navigation';
	import { darkMode } from '../stores';
	import { get } from 'svelte/store';
	import "./barstyles.css";

	// Import FontAwesome icons
	import { FontAwesomeIcon } from '@fortawesome/svelte-fontawesome';
	// Add this import for the thicker icons
	import { faArrowLeft as faArrowLeftSolid, faSun as faSunSolid, faMoon as faMoonSolid, faRedoAlt as faRedoAltSolid } from '@fortawesome/free-solid-svg-icons';

	export let title = ''; // Ensure title is passed as a prop

	let isDarkMode = false;
	darkMode.subscribe((value) => {
		isDarkMode = value;
	});

	const goBack = () => {
		history.back();
	};

	const toggleTheme = () => {
		darkMode.set(!get(darkMode));
	};

	const reloadPage = () => {
		location.reload(); // Reload the page
	};
</script>

<nav class:dark-mode={isDarkMode}>
    <div class="button-container">
        <div class="back-button" on:click={goBack}>
            <FontAwesomeIcon icon={faArrowLeftSolid} class="icon" />
        </div>
        <div class="reload-button" on:click={reloadPage}>
            <FontAwesomeIcon icon={faRedoAltSolid} class="icon" />
        </div>
    </div>
    <div class="title">
        <h1>{title}</h1>
    </div>
    <!-- Add a spacer to balance the button-container width -->
    <div class="button-container spacer"></div>
</nav>


