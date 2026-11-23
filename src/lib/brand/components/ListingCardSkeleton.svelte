<script lang="ts">
	import './stay-row.css';
	import Skeleton from './Skeleton.svelte';
</script>

<div class="bg-stay-tile" aria-hidden="true">
	<div class="bg-stay-media"><Skeleton width="100%" height="100%" radius="0" /></div>
	<div class="bg-stay-body">
		<div class="bg-stay-line"><Skeleton width="62%" height="12px" radius="6px" /></div>
		<div class="bg-stay-line"><Skeleton width="78%" height="12px" radius="6px" /></div>
		<div class="bg-stay-line"><Skeleton width="92%" height="12px" radius="6px" /></div>
	</div>
</div>
