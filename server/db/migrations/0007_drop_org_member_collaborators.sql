-- An organization owns its mods: its members reach them through membership, so only outside collaborators keep a row
DELETE FROM `mod_collaborators` WHERE EXISTS (
	SELECT 1 FROM `mods` m
	JOIN `organization_members` om ON om.`organization_id` = m.`organization_id`
	WHERE m.`id` = `mod_collaborators`.`mod_id` AND om.`user_id` = `mod_collaborators`.`user_id` AND om.`status` = 'accepted'
);
